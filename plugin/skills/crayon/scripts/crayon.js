/* 蜡笔童趣 · 风格积木 —— 挂在 wk.crayon 下。依赖 wk.c2d、wk.dry（drymedia）。
 * 孩子用蜡笔画画：先用一根颜色描出歪歪扭扭的外形，再来回涂满，涂出边也没关系；
 * 颜色鲜亮，纸纹从蜡底下透出来。太阳有笑脸，房子是三角屋顶，人是圆头加线条。
 * 长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const D = wk.dry;
  const K = (wk.crayon = {});

  /** 画纸 + 一盒蜡笔（STYLE.md「2. 色彩」） */
  K.palette = {
    paper: '#FBF6E9', // 图画纸
    red: '#E3412F',
    orange: '#F28C28',
    yellow: '#F5C925',
    green: '#4AAE4F',
    sky: '#5FA8E8',
    blue: '#2C6FD1',
    purple: '#8B52C1',
    pink: '#F07BA6',
    brown: '#8A5A2E',
    black: '#2A2A2A',
  };
  const P = K.palette;
  const TAU = Math.PI * 2;

  /** 图画纸（缓存）：米白、粗纸纹。每帧第一句。 */
  K.paper = function (ctx, s) {
    D.surface(ctx, s, { color: P.paper, tooth: 0.1, scale: 3, vignette: 0.06, seed: 21 });
  };

  /** 一组蜡笔笔触（粗纸纹、颗粒重）。参数同 wk.dry.paint。 */
  K.wax = function (ctx, s, o, draw) {
    D.paint(ctx, s, { grain: 0.62, scale: 3, seed: 23, ...o }, draw);
  };

  /** 把一组点抖一抖：孩子画不直的线。 */
  K.wobble = function (pts, amount, seed = 1) {
    const r = wk.rng(seed);
    return pts.map(([x, y]) => [x + r.range(-1, 1) * amount, y + r.range(-1, 1) * amount]);
  };

  /** 描边：粗、两道、歪。o: { color, width, progress, seed } */
  K.outline = function (g, pts, o) {
    D.line(g, pts, { alpha: 0.95, passes: 2, wobble: 0.45, taper: [0.03, 0.06], ...o });
  };

  /** 涂色：来回之字形涂满，涂出边一点点。o: { color, width, progress, angle, seed } */
  K.fill = function (g, poly, o) {
    D.scribble(g, poly, { alpha: 0.85, ...o, width: o.width ?? 10 });
  };

  /** 闭合多边形的点列（首尾相接，给 outline 用）。 */
  const ring = (pts) => [...pts, pts[0]];

  /**
   * 笑脸太阳：圆 + 一圈光芒 + 眼睛和笑嘴。返回绘制函数 (g, progress) => void。
   * @param {{x:number, y:number, r:number, u:number}} o
   */
  K.sun = function (o) {
    const { x, y, r, u } = o;
    const disk = D.ellipsePts(x, y, r, r, 0, TAU, 24);
    return (g, pr) => {
      K.outline(g, ring(K.wobble(disk, 3 * u, 1)), { color: P.orange, width: 7 * u, progress: wk.seg(pr, 0, 0.3), seed: 1 });
      K.fill(g, disk, { color: P.yellow, width: 12 * u, progress: wk.seg(pr, 0.25, 0.6), angle: 0.6, seed: 2 });
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * TAU;
        K.outline(g, [[x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25], [x + Math.cos(a) * r * 1.7, y + Math.sin(a) * r * 1.7]], { color: P.orange, width: 7 * u, progress: wk.stagger(wk.seg(pr, 0.55, 0.9), i, 10, 0, 1, 0.5), seed: 10 + i });
      }
      const kf = wk.seg(pr, 0.85, 1);
      if (kf > 0) {
        K.outline(g, [[x - r * 0.4, y - r * 0.15], [x - r * 0.3, y - r * 0.25], [x - r * 0.2, y - r * 0.15]], { color: P.black, width: 5 * u, progress: kf, seed: 31 });
        K.outline(g, [[x + r * 0.2, y - r * 0.15], [x + r * 0.3, y - r * 0.25], [x + r * 0.4, y - r * 0.15]], { color: P.black, width: 5 * u, progress: kf, seed: 32 });
        K.outline(g, [[x - r * 0.4, y + r * 0.2], [x, y + r * 0.45], [x + r * 0.4, y + r * 0.2]], { color: P.red, width: 6 * u, progress: kf, seed: 33 });
      }
    };
  };

  /** 房子：方墙、三角屋顶、门、两扇窗、烟囱。返回 { outline: (g,pr)=>void, fill: (g,pr)=>void }。 */
  K.house = function (o) {
    const { x, y, w, h, u } = o; // (x, y) 为墙的左下角
    const wall = [[x, y], [x, y - h], [x + w, y - h], [x + w, y]];
    const roof = [[x - w * 0.1, y - h], [x + w * 0.5, y - h - w * 0.55], [x + w * 1.1, y - h]];
    const door = [[x + w * 0.4, y], [x + w * 0.4, y - h * 0.5], [x + w * 0.6, y - h * 0.5], [x + w * 0.6, y]];
    const win1 = [[x + w * 0.1, y - h * 0.55], [x + w * 0.1, y - h * 0.85], [x + w * 0.3, y - h * 0.85], [x + w * 0.3, y - h * 0.55]];
    const win2 = win1.map(([px, py]) => [px + w * 0.6, py]);
    const chimney = [[x + w * 0.72, y - h - w * 0.2], [x + w * 0.72, y - h - w * 0.42], [x + w * 0.85, y - h - w * 0.42], [x + w * 0.85, y - h - w * 0.13]];
    const parts = [[wall, P.red, P.orange], [roof, P.brown, P.red], [chimney, P.brown, P.brown], [door, P.brown, P.yellow], [win1, P.blue, P.sky], [win2, P.blue, P.sky]];
    return {
      outline(g, pr) {
        parts.forEach(([pts, c], i) => K.outline(g, ring(K.wobble(pts, 3 * u, 40 + i)), { color: c, width: 7 * u, progress: wk.stagger(pr, i, parts.length, 0, 1, 0.4), seed: 40 + i }));
      },
      fill(g, pr) {
        parts.forEach(([pts, , f], i) => K.fill(g, pts, { color: f, width: 11 * u, progress: wk.stagger(pr, i, parts.length, 0, 1, 0.5), angle: 0.5 + i * 0.4, seed: 50 + i }));
      },
    };
  };

  /** 大树：棕色树干 + 一团云朵形的绿树冠 + 几个红果子。返回 (g, pr) => void。 */
  K.tree = function (o) {
    const { x, y, h, u } = o; // (x, y) 为树根
    const trunk = [[x - h * 0.07, y], [x - h * 0.05, y - h * 0.45], [x + h * 0.05, y - h * 0.45], [x + h * 0.07, y]];
    const crown = [];
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU, rr = h * 0.3 * (1 + 0.12 * Math.sin(i * 2.7));
      crown.push([x + Math.cos(a) * rr * 1.1, y - h * 0.68 + Math.sin(a) * rr]);
    }
    return (g, pr) => {
      K.outline(g, ring(K.wobble(trunk, 3 * u, 61)), { color: P.brown, width: 7 * u, progress: wk.seg(pr, 0, 0.25), seed: 61 });
      K.fill(g, trunk, { color: P.brown, width: 10 * u, progress: wk.seg(pr, 0.15, 0.4), angle: 1.5, seed: 62 });
      K.outline(g, ring(crown), { color: P.green, width: 8 * u, progress: wk.seg(pr, 0.3, 0.6), seed: 63 });
      K.fill(g, crown, { color: P.green, width: 13 * u, progress: wk.seg(pr, 0.5, 0.9), angle: 0.3, seed: 64 });
      const kc = wk.seg(pr, 0.85, 1);
      [[-0.12, -0.75], [0.1, -0.62], [0.02, -0.85], [-0.18, -0.58]].forEach(([dx, dy], i) => {
        if (kc <= 0) return;
        g.save();
        g.globalAlpha = kc;
        g.fillStyle = P.red;
        g.beginPath();
        g.arc(x + dx * h, y + dy * h, h * 0.03, 0, TAU);
        g.fill();
        g.restore();
      });
    };
  };

  /**
   * 小人：圆头、身体一个梯形裙子或长方衣服、四根线条手脚；wave 让一只手挥动。返回 (g, pr) => void。
   * @param {{x:number, y:number, h:number, color:string, hair?:string, wave?:number, u:number, seed?:number}} o (x, y) 为脚底中点
   */
  K.person = function (o) {
    const { x, y, h, u } = o, sd = o.seed ?? 70;
    const head = D.ellipsePts(x, y - h * 0.82, h * 0.13, h * 0.13, 0, TAU, 16);
    const body = [[x - h * 0.12, y - h * 0.66], [x + h * 0.12, y - h * 0.66], [x + h * 0.18, y - h * 0.32], [x - h * 0.18, y - h * 0.32]];
    const wave = o.wave ?? 0;
    return (g, pr) => {
      K.outline(g, ring(head), { color: P.black, width: 5 * u, progress: wk.seg(pr, 0, 0.25), seed: sd });
      if (o.hair) K.fill(g, D.ellipsePts(x, y - h * 0.9, h * 0.13, h * 0.06, Math.PI, TAU, 10), { color: o.hair, width: 8 * u, progress: wk.seg(pr, 0.2, 0.35), seed: sd + 1 });
      K.outline(g, ring(K.wobble(body, 2 * u, sd + 2)), { color: o.color, width: 6 * u, progress: wk.seg(pr, 0.25, 0.5), seed: sd + 2 });
      K.fill(g, body, { color: o.color, width: 9 * u, progress: wk.seg(pr, 0.4, 0.65), angle: 1.2, seed: sd + 3 });
      const kl = wk.seg(pr, 0.6, 0.9);
      K.outline(g, [[x - h * 0.08, y - h * 0.32], [x - h * 0.1, y]], { color: P.black, width: 5 * u, progress: kl, seed: sd + 4 });
      K.outline(g, [[x + h * 0.08, y - h * 0.32], [x + h * 0.1, y]], { color: P.black, width: 5 * u, progress: kl, seed: sd + 5 });
      K.outline(g, [[x - h * 0.12, y - h * 0.6], [x - h * 0.3, y - h * 0.42]], { color: P.black, width: 5 * u, progress: kl, seed: sd + 6 });
      const a = -0.9 - 0.5 * Math.sin(wave);
      K.outline(g, [[x + h * 0.12, y - h * 0.6], [x + h * 0.12 + Math.cos(a) * h * 0.25, y - h * 0.6 + Math.sin(a) * h * 0.25]], { color: P.black, width: 5 * u, progress: kl, seed: sd + 7 });
      const kf = wk.seg(pr, 0.9, 1);
      if (kf > 0) {
        g.save();
        g.globalAlpha = kf;
        g.fillStyle = P.black;
        for (const dx of [-0.05, 0.05]) { g.beginPath(); g.arc(x + dx * h, y - h * 0.84, h * 0.018, 0, TAU); g.fill(); }
        g.restore();
        K.outline(g, [[x - h * 0.05, y - h * 0.78], [x, y - h * 0.75], [x + h * 0.05, y - h * 0.78]], { color: P.red, width: 4 * u, progress: kf, seed: sd + 8 });
      }
    };
  };

  /** 小花：茎 + 五个圆瓣 + 花心。返回 (g, pr) => void。 */
  K.flower = function (o) {
    const { x, y, h, color, u } = o;
    return (g, pr) => {
      K.outline(g, [[x, y], [x + h * 0.05, y - h * 0.5], [x, y - h]], { color: P.green, width: 5 * u, progress: wk.seg(pr, 0, 0.4), seed: o.seed ?? 90 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        const k = wk.stagger(wk.seg(pr, 0.4, 1), i, 5, 0, 1, 0.5);
        if (k <= 0) continue;
        g.save();
        g.globalAlpha = k;
        g.fillStyle = color;
        g.beginPath();
        g.arc(x + Math.cos(a) * h * 0.14, y - h + Math.sin(a) * h * 0.14, h * 0.1, 0, TAU);
        g.fill();
        g.restore();
      }
      if (pr > 0.9) { g.fillStyle = P.yellow; g.beginPath(); g.arc(x, y - h, h * 0.07, 0, TAU); g.fill(); }
    };
  };

  /** 彩虹：七色弧一条条画出。返回 (g, pr) => void。 */
  K.rainbow = function (o) {
    const { x, y, r, u } = o;
    const colors = [P.red, P.orange, P.yellow, P.green, P.sky, P.blue, P.purple];
    return (g, pr) => colors.forEach((c, i) => {
      const rr = r - i * 13 * u;
      K.outline(g, D.ellipsePts(x, y, rr, rr * 0.75, Math.PI, TAU, 32), { color: c, width: 13 * u, progress: wk.stagger(pr, i, colors.length, 0, 1, 0.6), seed: 100 + i });
    });
  };

  /** 地面：一条波浪的草地线，下面涂绿。返回 (g, pr) => void。 */
  K.ground = function (o) {
    const { x0, x1, y, H, u } = o;
    const top = [];
    for (let i = 0; i <= 20; i++) top.push([x0 + (x1 - x0) * (i / 20), y + Math.sin(i * 1.3) * 6 * u]);
    const poly = [...top, [x1, H], [x0, H]];
    return (g, pr) => {
      K.outline(g, top, { color: P.green, width: 8 * u, progress: wk.seg(pr, 0, 0.4), seed: 110 });
      K.fill(g, poly, { color: P.green, width: 14 * u, progress: wk.seg(pr, 0.3, 1), angle: 0.15, seed: 111, alpha: 0.6 });
    };
  };

  /**
   * 蜡笔大字：每个字一种颜色，逐字涂出（裁切露出）。画在 K.wax 的回调里。
   * @param {CanvasRenderingContext2D} g
   * @param {string} text
   * @param {{x:number, y:number, size:number, progress?:number, colors?:string[]}} o x 为整行中心、y 为基线
   */
  K.title = function (g, text, o) {
    const chars = [...text];
    const colors = o.colors || [P.red, P.blue, P.green, P.orange, P.purple];
    g.save();
    g.font = wk.font('Long Cang', Math.round(o.size));
    g.textBaseline = 'alphabetic';
    const total = g.measureText(text).width * 1.1;
    let x = o.x - total / 2;
    chars.forEach((ch, i) => {
      const w = g.measureText(ch).width * 1.1;
      const k = wk.stagger(o.progress ?? 1, i, chars.length, 0, 1, 0.4);
      if (k > 0) {
        g.save();
        g.beginPath();
        g.rect(x - 4, o.y - o.size * 1.1, (w + 8) * k, o.size * 1.5);
        g.clip();
        g.fillStyle = colors[i % colors.length];
        g.translate(x + w / 2, o.y);
        g.rotate((i % 2 ? 1 : -1) * 0.06);
        g.fillText(ch, -w / 2.2, 0);
        g.restore();
      }
      x += w;
    });
    g.restore();
  };
})();
