/* 木版年画 · 风格积木 —— 挂在 wk.nianhua 下。依赖 wk.c2d（canvas2d）。
 * 年画是"一版一色"套印出来的：先印墨线版，再一版一版刷上红、黄、绿、桃红、紫。
 * 每一版都是平涂色块，带木纹的不匀和一点套版错位，用 multiply 叠到纸上。
 * 这里把一幅画拆成若干"版"（plate），每版是同一颜色的一组形；镜头只控制每版刷到哪。
 * 尺寸按 1080p 设计，传 u: s.u 换算。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const N = (wk.nianhua = {});

  /** 纸 + 墨 + 五色（STYLE.md「2. 色彩」） */
  N.palette = {
    paper: '#ECDDBC', // 粗纸
    ink: '#1E1712', // 墨线版
    red: '#D8262F', // 大红
    peach: '#EC6F8E', // 桃红
    green: '#2E9A5E', // 品绿
    yellow: '#F2C21E', // 槐黄
    purple: '#5A4A9C', // 青紫
    skin: '#F7DDBF', // 粉（肤色，留纸或极淡）
  };
  const P = N.palette;
  const TAU = Math.PI * 2;

  // ───────────── 纸 · 技法「粗纸」 ─────────────

  /** 粗纸背景（缓存）：暖黄、纤维明显、四边略旧。每帧第一句。 */
  N.paper = function (ctx, s, seed = 11) {
    const img = C.cached(`nianhua-paper:${s.W}x${s.H}:${seed}`, s.W, s.H, (g, w, h) => {
      g.drawImage(C.paper(w, h, { color: P.paper, seed, fibers: 900, grain: 0.08, mottle: 0.035 }), 0, 0);
      const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.4, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(110,70,30,0.25)');
      g.fillStyle = v;
      g.fillRect(0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };

  // 木纹：横向细长的不匀（与 t 无关，缓存）
  function grain(w, h, u, seed) {
    return C.cached(`nianhua-grain:${w}x${h}:${seed}`, w, h, (g) => {
      const n = wk.noise(seed);
      const step = Math.max(2, Math.round(2 * u));
      for (let y = 0; y < h; y += step) {
        for (let x = 0; x < w; x += step * 6) {
          const v = n.fbm2(x / (260 * u), y / (9 * u), 3);
          if (v > 0.18) {
            g.fillStyle = `rgba(0,0,0,${Math.min(0.85, (v - 0.18) * 1.6)})`;
            g.fillRect(x, y, step * 6, step);
          }
        }
      }
      // 小白点：纸纤维没吃墨
      const r = wk.rng(seed + 1);
      g.fillStyle = 'rgba(0,0,0,0.9)';
      for (let i = 0; i < (w * h) / (900 * u * u); i++) g.fillRect(r() * w, r() * h, r.range(1, 2.5) * u, r.range(1, 2.5) * u);
    });
  }

  const scratch = {};
  function layer(w, h) {
    const k = `${w}x${h}`;
    if (!scratch[k]) scratch[k] = C.offscreen(w, h);
    const l = scratch[k];
    l.ctx.setTransform(1, 0, 0, 1, 0, 0);
    l.ctx.globalCompositeOperation = 'source-over';
    l.ctx.globalAlpha = 1;
    l.ctx.filter = 'none';
    l.ctx.clearRect(0, 0, w, h);
    return l;
  }

  // ───────────── 刷印 · 技法「刷印」「套版」「木纹」 ─────────────

  /**
   * 刷印一版：fill 形填色（或 stroke 线），带木纹不匀与套版错位，被"棕刷"从左到右刷出来。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {object} plate
   * @param {string} plate.color
   * @param {(g:CanvasRenderingContext2D)=>void} plate.draw  在 g 上画出这一版的全部形（fillStyle/strokeStyle 已设为本色）
   * @param {number} [plate.progress=1]  刷印进度 0→1（左→右）
   * @param {number[]} [plate.offset=[0,0]] 套版错位（像素）
   * @param {number} [plate.grainSeed=3]
   * @param {number[]} [plate.span]  刷的横向范围 [x0, x1]，默认整幅
   * @param {(g:CanvasRenderingContext2D)=>void} [view]  取景变换（同 N.view），在离屏层上复用
   */
  N.print = function (ctx, s, plate, view) {
    const pr = wk.clamp(plate.progress ?? 1);
    if (pr <= 0) return;
    const l = layer(s.W, s.H);
    const g = l.ctx;
    g.save();
    if (view) view(g);
    const [ox, oy] = plate.offset || [0, 0];
    g.translate(ox, oy);
    g.fillStyle = plate.color;
    g.strokeStyle = plate.color;
    g.lineJoin = 'round';
    g.lineCap = 'round';
    plate.draw(g);
    g.restore();
    // 木纹不匀：挖掉一部分
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 0.35;
    g.drawImage(grain(s.W, s.H, s.u, plate.grainSeed ?? 3), 0, 0);
    g.globalAlpha = 1;
    // 棕刷：从左到右刷出，前缘毛糙
    if (pr < 1) {
      const [x0, x1] = plate.span || [0, s.W];
      const edge = x0 + (x1 - x0 + 160 * s.u) * pr - 80 * s.u;
      g.globalCompositeOperation = 'destination-in';
      const grad = g.createLinearGradient(edge - 80 * s.u, 0, edge + 80 * s.u, 0);
      grad.addColorStop(0, '#000');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, s.W, s.H);
    }
    g.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(l.canvas, 0, 0);
    ctx.restore();
  };

  // ───────────── 形 · 技法「娃娃」「鲤鱼」「祥云」「边框」 ─────────────

  const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
  const ellipse = (g, x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, TAU); };
  function poly(g, pts, close = true) {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    if (close) g.closePath();
  }
  function smooth(g, pts, close = true) {
    const sm = C.smoothPath(close ? [...pts, pts[0], pts[1]] : pts, 3).pts;
    poly(g, sm, close);
  }

  /** 鲤鱼的轮廓与部件（局部坐标：鱼头在原点左侧，沿 +x 到尾，长约 3.4）。 */
  function carpParts() {
    return {
      body: [[-1.7, 0], [-1.4, -0.5], [-0.6, -0.78], [0.4, -0.7], [1.2, -0.38], [1.55, -0.12], [1.55, 0.12], [1.2, 0.38], [0.4, 0.66], [-0.6, 0.7], [-1.4, 0.48]],
      tail: [[1.45, 0], [2.1, -0.75], [2.35, -0.6], [2.0, 0], [2.35, 0.6], [2.1, 0.75]],
      fin: [[-0.2, -0.72], [0.1, -1.2], [0.7, -1.05], [0.6, -0.66]],
      belly: [[-1.5, 0.15], [-0.6, 0.6], [0.4, 0.55], [1.2, 0.25], [0.3, 0.3], [-0.6, 0.28]],
    };
  }

  /**
   * 一幅"娃娃抱鲤鱼"的版：返回 { ink, red, yellow, green, peach, purple } 六版的 draw 函数。
   * @param {{x:number, y:number, S:number}} o 娃娃头中心与尺度（S = 头半径，像素）
   */
  N.childWithCarp = function ({ x, y, S }) {
    const T = (px, py) => [x + px * S, y + py * S];
    const cp = carpParts();
    const fx = x + 0.15 * S, fy = y + 2.0 * S, fa = -0.42, fs = S * 1.05;
    const F = (px, py) => {
      const ca = Math.cos(fa), sa = Math.sin(fa);
      return [fx + (px * ca - py * sa) * fs, fy + (px * sa + py * ca) * fs];
    };
    const Fp = (pts) => pts.map(([a, b]) => F(a, b));
    const scales = [];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) scales.push(F(-0.7 + i * 0.5 + j * 0.25, -0.35 + j * 0.35));
    return {
      ink(g) {
        g.lineWidth = 0.075 * S;
        // 头、髻、脸
        circle(g, ...T(0, 0), S); g.stroke();
        circle(g, ...T(-0.78, -0.8), 0.36 * S); g.fill();
        circle(g, ...T(0.78, -0.8), 0.36 * S); g.fill();
        poly(g, [T(-0.45, -0.92), T(0, -0.62), T(0.45, -0.92), T(0.2, -1.02), T(-0.2, -1.02)]); g.fill();
        g.lineWidth = 0.06 * S;
        for (const sx of [-1, 1]) {
          g.beginPath(); g.arc(...T(sx * 0.38, -0.05), 0.16 * S, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); // 眉
          g.beginPath(); g.arc(...T(sx * 0.36, 0.12), 0.12 * S, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); // 笑眼
        }
        g.beginPath(); g.arc(...T(0, 0.48), 0.14 * S, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
        // 身、肚兜、手脚
        g.lineWidth = 0.075 * S;
        smooth(g, [T(-0.85, 0.95), T(-1.15, 2.0), T(-0.8, 2.9), T(0.8, 2.9), T(1.15, 2.0), T(0.85, 0.95)]); g.stroke();
        poly(g, [T(-0.55, 1.1), T(0.55, 1.1), T(0.85, 2.2), T(0, 2.75), T(-0.85, 2.2)]); g.stroke();
        ellipse(g, ...T(-0.55, 3.15), 0.32 * S, 0.24 * S); g.stroke();
        ellipse(g, ...T(0.55, 3.15), 0.32 * S, 0.24 * S); g.stroke();
        // 鱼：先把鱼身挡住的线挖掉（墨线版上没有被遮住的线）
        g.save();
        g.globalCompositeOperation = 'destination-out';
        smooth(g, Fp(cp.body)); g.fill();
        poly(g, Fp(cp.tail)); g.fill();
        g.restore();
        smooth(g, Fp(cp.body)); g.stroke();
        poly(g, Fp(cp.tail)); g.stroke();
        poly(g, Fp(cp.fin)); g.stroke();
        g.lineWidth = 0.05 * S;
        for (const [sx, sy] of scales) { g.beginPath(); g.arc(sx, sy, 0.2 * fs, -0.9 + fa, 0.9 + fa); g.stroke(); }
        circle(g, ...F(-1.2, -0.15), 0.12 * fs); g.fill();
        for (const d of [-0.4, 0, 0.4]) { g.beginPath(); g.moveTo(...F(1.6, d * 0.2)); g.lineTo(...F(2.15, d * 1.3)); g.stroke(); }
        // 抱鱼的手
        g.lineWidth = 0.075 * S;
        ellipse(g, ...T(-0.95, 2.15), 0.26 * S, 0.2 * S, 0.5); g.stroke();
        ellipse(g, ...T(1.0, 1.55), 0.26 * S, 0.2 * S, -0.4); g.stroke();
      },
      red(g) {
        poly(g, [T(-0.55, 1.1), T(0.55, 1.1), T(0.85, 2.2), T(0, 2.75), T(-0.85, 2.2)]); g.fill();
        smooth(g, Fp(cp.body)); g.fill();
        poly(g, Fp(cp.tail)); g.fill();
        circle(g, ...T(0, 0.5), 0.07 * S); g.fill(); // 嘴
      },
      yellow(g) {
        smooth(g, Fp(cp.belly)); g.fill();
        g.lineWidth = 0.12 * S;
        poly(g, [T(-0.5, 1.15), T(0.5, 1.15), T(0.78, 2.18), T(0, 2.68), T(-0.78, 2.18)]); g.stroke();
        smooth(g, [T(-0.85, 0.95), T(-1.15, 2.0), T(-0.8, 2.9), T(0.8, 2.9), T(1.15, 2.0), T(0.85, 0.95)]);
        // 裤：槐黄
        g.save(); g.clip(); g.fillRect(...T(-1.3, 2.4), 2.6 * S, 0.6 * S); g.restore();
      },
      green(g) {
        poly(g, Fp(cp.fin)); g.fill();
        ellipse(g, ...T(-0.55, 3.15), 0.32 * S, 0.24 * S); g.fill();
        ellipse(g, ...T(0.55, 3.15), 0.32 * S, 0.24 * S); g.fill();
      },
      peach(g) {
        circle(g, ...T(-0.5, 0.33), 0.22 * S); g.fill();
        circle(g, ...T(0.5, 0.33), 0.22 * S); g.fill();
        circle(g, ...T(0, -0.2), 0.08 * S); g.fill(); // 眉心红点
      },
      purple(g) {
        circle(g, ...T(-0.78, -0.8), 0.18 * S); g.fill();
        circle(g, ...T(0.78, -0.8), 0.18 * S); g.fill();
        for (const [sx, sy] of scales) { circle(g, sx, sy + 0.04 * fs, 0.05 * fs); g.fill(); }
      },
    };
  };

  /** 祥云：一朵卷云（三个旋涡 + 云尾），返回 { ink, fill } 两个 draw。 */
  N.cloud = function ({ x, y, S, flip = false }) {
    const f = flip ? -1 : 1;
    const T = (px, py) => [x + px * S * f, y + py * S];
    const spirals = [[0, 0, 0.5], [0.75, -0.25, 0.38], [-0.7, 0.05, 0.34]];
    const outline = (g) => {
      g.beginPath();
      for (const [cx, cy, r] of spirals) { g.moveTo(...T(cx + r, cy)); g.arc(...T(cx, cy), r * S, 0, TAU); }
      g.moveTo(...T(-0.9, 0.3));
      g.quadraticCurveTo(...T(-1.6, 0.5), ...T(-2.1, 0.2));
    };
    return {
      ink(g) {
        g.lineWidth = 0.09 * S;
        outline(g); g.stroke();
        for (const [cx, cy, r] of spirals) {
          const pts = [];
          for (let k = 0; k <= 16; k++) { const a = k * 0.5, rr = r * (0.75 - k * 0.04); pts.push(T(cx + Math.cos(a * f) * rr, cy + Math.sin(a) * rr)); }
          poly(g, pts, false); g.stroke();
        }
      },
      fill(g) {
        g.beginPath();
        for (const [cx, cy, r] of spirals) { g.moveTo(...T(cx + r, cy)); g.arc(...T(cx, cy), r * S, 0, TAU); }
        g.fill();
      },
    };
  };

  /**
   * 荷：一张大荷叶（叶脉放射）+ 一朵荷花。返回 { ink, green, peach } 三个 draw。
   * @param {{x:number, y:number, S:number, flip?:boolean}} o 荷叶中心与半径
   */
  N.lotus = function ({ x, y, S, flip = false }) {
    const f = flip ? -1 : 1;
    const T = (px, py) => [x + px * S * f, y + py * S];
    const leaf = [];
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI * (1 + i / 24);
      const r = 1 + 0.07 * Math.sin(i * 2.1);
      leaf.push(T(Math.cos(a) * r * 1.25, Math.sin(a) * r * 0.55));
    }
    leaf.push(T(1.2, 0.12), T(0, 0.3), T(-1.2, 0.12));
    const petals = [[0, -1], [-0.55, -0.75], [0.55, -0.75], [-0.85, -0.3], [0.85, -0.3]];
    const fx = 0.95, fy = -0.75, fr = 0.42;
    const petal = (g, [px, py]) => {
      const a = Math.atan2(py, px * f);
      const bx = x + fx * S * f, by = y + fy * S;
      const tip = [bx + Math.cos(a) * fr * S * 1.4, by + Math.sin(a) * fr * S * 1.4];
      const l = [bx + Math.cos(a - 0.5) * fr * S, by + Math.sin(a - 0.5) * fr * S];
      const r = [bx + Math.cos(a + 0.5) * fr * S, by + Math.sin(a + 0.5) * fr * S];
      g.beginPath();
      g.moveTo(bx, by);
      g.quadraticCurveTo(...l, ...tip);
      g.quadraticCurveTo(...r, bx, by);
      g.closePath();
    };
    return {
      ink(g) {
        g.lineWidth = 0.05 * S;
        poly(g, leaf); g.stroke();
        for (let i = 2; i < 23; i += 4) { g.beginPath(); g.moveTo(...T(0, 0.1)); g.lineTo(...leaf[i]); g.stroke(); }
        g.beginPath(); g.moveTo(...T(fx, fy + 0.1)); g.quadraticCurveTo(...T(fx * 0.8, -0.2), ...T(0.5, 0.1)); g.stroke();
        for (const p of petals) { petal(g, p); g.stroke(); }
      },
      green(g) { poly(g, leaf); g.fill(); },
      peach(g) { for (const p of petals) { petal(g, p); g.fill(); } },
    };
  };

  /** 边框：外粗内细两道墨框 + 四角回纹。返回 ink draw。 */
  N.frame = function ({ x, y, w, h, u }) {
    return (g) => {
      g.lineWidth = 10 * u;
      g.strokeRect(x, y, w, h);
      g.lineWidth = 3 * u;
      const m = 18 * u;
      g.strokeRect(x + m, y + m, w - 2 * m, h - 2 * m);
      const c = 46 * u;
      for (const [cx, cy, sx, sy] of [[x + m, y + m, 1, 1], [x + w - m, y + m, -1, 1], [x + m, y + h - m, 1, -1], [x + w - m, y + h - m, -1, -1]]) {
        poly(g, [[cx, cy + sy * c], [cx + sx * c, cy + sy * c], [cx + sx * c, cy], [cx + sx * c * 0.45, cy], [cx + sx * c * 0.45, cy + sy * c * 0.55]], false);
        g.stroke();
      }
    };
  };

  /**
   * 横批标题：一块红底横幅，墨字。返回 { red, ink } 两个 draw。
   * @param {{x:number, y:number, w:number, h:number, text:string, family?:string}} o x,y 为中心
   */
  N.banner = function (o) {
    return {
      red(g) { g.fillRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h); },
      ink(g) {
        g.lineWidth = o.h * 0.06;
        g.strokeRect(o.x - o.w / 2, o.y - o.h / 2, o.w, o.h);
        g.font = wk.font(o.family || 'ZCOOL XiaoWei', Math.round(o.h * 0.72));
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        const chars = [...o.text], step = (o.w * 0.8) / chars.length;
        chars.forEach((ch, i) => g.fillText(ch, o.x - o.w * 0.4 + step * (i + 0.5), o.y + o.h * 0.04));
      },
    };
  };

  /**
   * 画坊印：红色方印，印下去（不走刷印），用于收尾。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, size:number, text:string, progress?:number}} o
   */
  N.stamp = function (ctx, o) {
    C.seal(ctx, { color: P.red, family: 'Ma Shan Zheng', ...o });
  };

  /** 套版错位：每版一个固定的小偏移（与 t 无关）。 */
  N.offsets = function (u, seed = 5) {
    const r = wk.rng(seed);
    const off = () => [r.range(-3, 3) * u, r.range(-3, 3) * u];
    return { ink: [0, 0], red: off(), yellow: off(), green: off(), peach: off(), purple: off() };
  };

  /** 取景：返回一个可传给 N.print 的变换函数，也可直接作用于 ctx。 */
  N.view = function (s, v) {
    return (g) => {
      g.translate(s.W / 2, s.H / 2);
      g.scale(v.zoom, v.zoom);
      g.translate(-v.cx, -v.cy);
    };
  };
})();
