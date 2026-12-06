/* 粉笔黑板 · 风格积木 —— 挂在 wk.chalk 下。依赖 wk.c2d、wk.dry（drymedia）。
 * 黑板讲解的画面：墨绿板面上留着擦不干净的旧粉笔印，老师一边讲一边写字、画图、画箭头、圈重点。
 * 粉笔是浅色画材，笔触带板面颗粒，直接盖在板上（source-over）。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const D = wk.dry;
  const K = (wk.chalk = {});

  /** 黑板 + 四色粉笔（STYLE.md「2. 色彩」） */
  K.palette = {
    board: '#24392F', // 墨绿板面
    boardDeep: '#1A2A22', // 板边
    frame: '#7A5432', // 木框
    white: '#EEEDE6', // 白粉笔：正文、线
    yellow: '#F2D36B', // 黄粉笔：重点、标题
    pink: '#EF9AA8', // 粉粉笔：强调、警示
    blue: '#8FC4E6', // 蓝粉笔：第二类事物
  };
  const P = K.palette;
  const TAU = Math.PI * 2;

  /**
   * 黑板（缓存）：墨绿板面、板面颗粒、擦过留下的旧粉笔雾、四边木框。每帧第一句。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{frame?: boolean, seed?: number}} [o]
   */
  K.board = function (ctx, s, o = {}) {
    const frame = o.frame !== false, seed = o.seed ?? 3;
    const img = C.cached(`chalk-board:${s.W}x${s.H}:${frame}:${seed}`, s.W, s.H, (g, w, h) => {
      const u = s.u;
      g.fillStyle = P.board;
      g.fillRect(0, 0, w, h);
      // 板面颗粒
      const t = D.tooth(w, h, { scale: 2 * u, seed });
      g.globalAlpha = 0.08;
      g.drawImage(t, 0, 0);
      g.globalAlpha = 1;
      // 旧粉笔雾：擦过的横向抹痕
      const r = wk.rng(seed + 5);
      g.filter = `blur(${18 * u}px)`;
      for (let i = 0; i < 14; i++) {
        g.fillStyle = C.rgba(P.white, r.range(0.03, 0.07));
        const x = r() * w, y = r() * h;
        g.beginPath();
        g.ellipse(x, y, r.range(120, 380) * u, r.range(20, 60) * u, r.range(-0.15, 0.15), 0, TAU);
        g.fill();
      }
      g.filter = 'none';
      // 擦不干净的旧字迹：几道极淡的短线
      g.strokeStyle = C.rgba(P.white, 0.05);
      g.lineWidth = 3 * u;
      for (let i = 0; i < 40; i++) {
        const x = r() * w, y = r() * h;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + r.range(20, 60) * u, y + r.range(-10, 10) * u);
        g.stroke();
      }
      // 暗角
      const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(0,0,0,0.35)');
      g.fillStyle = v;
      g.fillRect(0, 0, w, h);
      if (frame) {
        const b = 22 * u;
        g.fillStyle = P.frame;
        g.fillRect(0, 0, w, b);
        g.fillRect(0, 0, b, h);
        g.fillRect(w - b, 0, b, h);
        g.fillRect(0, h - b * 1.6, w, b * 1.6);
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.fillRect(b, b, w - 2 * b, 4 * u);
        g.fillRect(0, h - b * 1.6, w, 5 * u);
        // 粉笔槽里的两截粉笔
        g.fillStyle = P.white;
        g.fillRect(w * 0.72, h - b * 1.15, 60 * u, 12 * u);
        g.fillStyle = P.yellow;
        g.fillRect(w * 0.78, h - b * 1.1, 42 * u, 11 * u);
      }
    });
    ctx.drawImage(img, 0, 0);
  };

  /** 一组粉笔笔触（板面颗粒、盖在板上）。参数同 wk.dry.paint。 */
  K.draw = function (ctx, s, o, draw) {
    D.paint(ctx, s, { grain: 0.5, scale: 1.8, seed: 9, blend: 'source-over', ...o }, draw);
  };

  /** 粉笔线：两道、轻微抖动。o: { width, color, progress, seed } */
  K.line = function (g, pts, o) {
    D.line(g, pts, { color: P.white, alpha: 0.9, passes: 2, wobble: 0.3, taper: [0.06, 0.12], ...o });
  };

  /**
   * 箭头：一根线加箭头两笔，按 progress 画出（箭头在线画完后出现）。
   * @param {CanvasRenderingContext2D} g
   * @param {number[][]} pts 路径点（最后一点为箭头尖）
   * @param {{width:number, color?:string, progress?:number, head?:number, seed?:number}} o
   */
  K.arrow = function (g, pts, o) {
    const pr = o.progress ?? 1;
    K.line(g, pts, { ...o, progress: wk.seg(pr, 0, 0.8) });
    const kh = wk.seg(pr, 0.75, 1);
    if (kh <= 0) return;
    const [x, y] = pts[pts.length - 1], [px, py] = pts[pts.length - 2];
    const a = Math.atan2(y - py, x - px), h = o.head ?? o.width * 7;
    for (const s of [-1, 1]) K.line(g, [[x, y], [x - Math.cos(a + s * 0.45) * h, y - Math.sin(a + s * 0.45) * h]], { ...o, progress: kh, seed: (o.seed ?? 1) + s + 5 });
  };

  /** 手画圈：一圈多一点（首尾错开），圈重点用。 */
  K.circle = function (g, x, y, rx, ry, o) {
    const r = wk.rng(o.seed ?? 3);
    const pts = [];
    for (let i = 0; i <= 30; i++) {
      const a = -0.6 + (i / 30) * (TAU + 0.5);
      const k = 1 + r.range(-0.03, 0.03) + 0.05 * (i / 30);
      pts.push([x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k]);
    }
    K.line(g, pts, o);
  };

  /** 下划线：一道略带弧度的线。 */
  K.underline = function (g, x0, x1, y, o) {
    K.line(g, [[x0, y + 2 * (o.u ?? 1)], [(x0 + x1) / 2, y - 3 * (o.u ?? 1)], [x1, y + 1 * (o.u ?? 1)]], o);
  };

  /**
   * 粉笔字：逐字从左往右写出（每个字按笔画方向用裁切露出）。画在 K.draw 的回调里。
   * @param {CanvasRenderingContext2D} g
   * @param {string} text
   * @param {{x:number, y:number, size:number, color?:string, progress?:number, family?:string, align?:CanvasTextAlign}} o y 为基线
   * @returns {number} 整行宽度
   */
  K.write = function (g, text, o) {
    const chars = [...text];
    g.save();
    g.font = wk.font(o.family || 'Long Cang', Math.round(o.size));
    g.textBaseline = 'alphabetic';
    g.textAlign = 'left';
    g.fillStyle = o.color || P.white;
    const total = g.measureText(text).width;
    let x = o.align === 'center' ? o.x - total / 2 : o.align === 'right' ? o.x - total : o.x;
    chars.forEach((ch, i) => {
      const w = g.measureText(ch).width;
      const k = wk.stagger(o.progress ?? 1, i, chars.length, 0, 1, 0.3);
      if (k > 0) {
        g.save();
        g.beginPath();
        g.rect(x - 2, o.y - o.size * 1.1, (w + 4) * k, o.size * 1.5);
        g.clip();
        g.fillText(ch, x, o.y);
        g.restore();
      }
      x += w;
    });
    g.restore();
    return total;
  };

  /**
   * 太阳：一个圈加一圈短光芒（黄粉笔）。画在 K.draw 的回调里。
   * @param {CanvasRenderingContext2D} g
   * @param {{x:number, y:number, r:number, progress?:number, u:number}} o
   */
  K.sun = function (g, o) {
    const pr = o.progress ?? 1;
    K.circle(g, o.x, o.y, o.r, o.r, { width: 5 * o.u, color: P.yellow, progress: wk.seg(pr, 0, 0.5), seed: 21 });
    const n = 12;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU;
      const k = wk.stagger(wk.seg(pr, 0.45, 1), i, n, 0, 1, 0.5);
      K.line(g, [[o.x + Math.cos(a) * o.r * 1.3, o.y + Math.sin(a) * o.r * 1.3], [o.x + Math.cos(a) * o.r * 1.75, o.y + Math.sin(a) * o.r * 1.75]], { width: 4 * o.u, color: P.yellow, progress: k, seed: 30 + i });
    }
  };

  /**
   * 眼睛：杏仁形 + 瞳孔（白粉笔）。
   * @param {CanvasRenderingContext2D} g
   * @param {{x:number, y:number, r:number, progress?:number, u:number}} o
   */
  K.eye = function (g, o) {
    const pr = o.progress ?? 1, { x, y, r } = o;
    K.line(g, [[x - r, y], [x - r * 0.4, y - r * 0.55], [x + r * 0.4, y - r * 0.55], [x + r, y]], { width: 4 * o.u, progress: wk.seg(pr, 0, 0.4), seed: 41 });
    K.line(g, [[x - r, y], [x - r * 0.4, y + r * 0.55], [x + r * 0.4, y + r * 0.55], [x + r, y]], { width: 4 * o.u, progress: wk.seg(pr, 0.3, 0.7), seed: 42 });
    K.circle(g, x, y, r * 0.3, r * 0.3, { width: 4 * o.u, progress: wk.seg(pr, 0.6, 1), seed: 43 });
  };

  /**
   * 粉笔点：一片小点（如空气分子），按 progress 依次点上。
   * @param {CanvasRenderingContext2D} g
   * @param {number[][]} pts 点位
   * @param {{r:number, color?:string, progress?:number}} o
   */
  K.dots = function (g, pts, o) {
    g.save();
    g.fillStyle = o.color || P.white;
    pts.forEach(([x, y], i) => {
      const k = wk.stagger(o.progress ?? 1, i, pts.length, 0, 1, 0.8);
      if (k <= 0) return;
      g.globalAlpha = Math.min(1, k * 2) * 0.9;
      g.beginPath();
      g.arc(x, y, o.r * (0.8 + 0.4 * ((i * 7) % 5) / 5), 0, TAU);
      g.fill();
    });
    g.restore();
  };

  /**
   * 板擦擦过：一道横向的宽抹痕，擦掉下面的字迹（画在主画布上，粉笔之后）。k 0→1 为擦的进度。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {{x0:number, x1:number, y:number, h:number, k:number}} o
   */
  K.erase = function (ctx, s, o) {
    if (o.k <= 0) return;
    const x = wk.lerp(o.x0, o.x1, wk.ease.sineInOut(o.k));
    ctx.save();
    ctx.fillStyle = P.board;
    ctx.filter = `blur(${10 * s.u}px)`;
    ctx.fillRect(o.x0, o.y - o.h / 2, x - o.x0, o.h);
    ctx.filter = `blur(${16 * s.u}px)`;
    ctx.fillStyle = C.rgba(P.white, 0.08);
    ctx.fillRect(o.x0, o.y - o.h / 2, x - o.x0, o.h);
    ctx.restore();
  };
})();
