/* wetmedia 工具包 —— 挂在 wk.wet 下。依赖 wk.c2d（canvas2d）。
 * 水彩的三个特征：透明（一层层 multiply 罩上去）、水迹边（颜料被水推到边缘积成一圈深色）、
 * 颗粒沉淀（颜料沉进纸纹凹处）。wash 一次画一块颜色，带这三样；progress 让颜色从一点洇开。
 * 规则：随机性只来自 seed；所有函数是 t 的纯函数（progress 由调用方给出）。尺寸为实际像素。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const wet = (wk.wet = {});
  const TAU = Math.PI * 2;

  /**
   * 冷压水彩纸（缓存）：暖白底、柔和的凹凸纹（左上受光）、极淡的暗角。每帧第一句。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{color?:string, seed?:number, relief?:number}} [o] relief 凹凸明显程度 0..1
   */
  wet.paper = function (ctx, s, o = {}) {
    const color = o.color || '#F7F3EA', seed = o.seed ?? 5, relief = o.relief ?? 0.5;
    const img = C.cached(`wet-paper:${s.W}x${s.H}:${color}:${seed}:${relief}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = color;
      g.fillRect(0, 0, w, h);
      g.drawImage(bumps(w, h, s.u, seed, relief), 0, 0);
      const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.4, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      v.addColorStop(0, 'rgba(0,0,0,0)');
      v.addColorStop(1, 'rgba(60,40,20,0.12)');
      g.fillStyle = v;
      g.fillRect(0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };

  // 纸纹凹凸：低分辨率噪声的"浮雕"——左上亮、右下暗
  function bumps(w, h, u, seed, relief) {
    return C.cached(`wet-bumps:${w}x${h}:${seed}:${relief}`, w, h, (g) => {
      const q = Math.max(2, Math.round(4 * u));
      const lw = Math.ceil(w / q), lh = Math.ceil(h / q);
      const n = wk.noise(seed);
      const lo = C.offscreen(lw, lh);
      const img = lo.ctx.createImageData(lw, lh);
      for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
        const f = (a, b) => n.n2(a * 0.35, b * 0.35) * 0.7 + n.n2(a * 0.09, b * 0.09) * 0.3;
        const d = f(x, y) - f(x + 1, y + 1);
        const i = (y * lw + x) * 4;
        const v = d > 0 ? 255 : 0;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = Math.min(255, Math.abs(d) * 110 * relief);
      }
      lo.ctx.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(lo.canvas, 0, 0, w, h);
    });
  }

  // 颗粒沉淀纹理：白色 + alpha（挖掉的部分）
  function granules(w, h, u, seed) {
    return C.cached(`wet-gran:${w}x${h}:${seed}`, w, h, (g) => {
      const q = Math.max(1, Math.round(1.5 * u));
      const lw = Math.ceil(w / q), lh = Math.ceil(h / q);
      const n = wk.noise(seed + 7);
      const lo = C.offscreen(lw, lh);
      const img = lo.ctx.createImageData(lw, lh);
      for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
        const v = n.n2(x * 0.6, y * 0.6) * 0.6 + n.n2(x * 0.15, y * 0.15) * 0.4;
        const i = (y * lw + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = Math.max(0, Math.min(255, (v + 0.05) * 320));
      }
      lo.ctx.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(lo.canvas, 0, 0, w, h);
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

  /**
   * 把多边形边缘按噪声推出不规则的水边（纯函数）。
   * @param {number[][]} pts @param {number} amount 推出幅度（像素） @param {number} [seed=1]
   * @returns {number[][]}
   */
  wet.wobble = function (pts, amount, seed = 1) {
    const sm = C.smoothPath([...pts, pts[0], pts[1]], Math.max(3, amount * 0.6)).pts;
    const n = wk.noise(seed);
    const out = [];
    for (let i = 0; i < sm.length; i++) {
      const [x, y] = sm[i], [x2, y2] = sm[(i + 1) % sm.length], [x1, y1] = sm[(i - 1 + sm.length) % sm.length];
      const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
      const k = n.n1(i * 0.15) * 0.7 + n.n1(i * 0.6 + 9) * 0.3;
      out.push([x - (dy / d) * k * amount, y + (dx / d) * k * amount]);
    }
    return out;
  };

  function pathOf(pts) {
    const p = new Path2D();
    pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();
    return p;
  }

  // 从一点洇开的不规则圆（progress 的遮罩）
  function spreadPath(cx, cy, R, seed) {
    const n = wk.noise(seed + 3);
    const p = new Path2D();
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * TAU;
      const r = R * (1 + 0.18 * n.n1(i * 0.35));
      i ? p.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r) : p.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    p.closePath();
    return p;
  }

  /**
   * 一块水彩晕染。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {number[][]} poly 形（多边形点，会被推出不规则水边）
   * @param {object} o
   * @param {string} o.color
   * @param {number} [o.alpha=0.55]     透明度（层层罩染时用 0.3–0.6）
   * @param {string} [o.color2]         第二种颜色：从 o.from 向外由 color 过渡到 color2（湿中湿的混色）
   * @param {number} [o.edge=0.5]       水迹边深浅 0..1
   * @param {number} [o.wobble=6]       水边不规则幅度（像素）
   * @param {number} [o.soft=1.5]       边缘柔化（像素；湿画法取 8–20）
   * @param {number} [o.granulate=0.35] 颗粒沉淀 0..1
   * @param {number} [o.progress=1]     从 o.from 洇开的进度
   * @param {number[]} [o.from]         洇开的起点 [x, y]，默认形的中心
   * @param {(g:CanvasRenderingContext2D)=>void} [o.view] 取景变换
   * @param {number} [o.seed=1]
   */
  wet.wash = function (ctx, s, poly, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const u = s.u, seed = o.seed ?? 1;
    const shape = wet.wobble(poly, o.wobble ?? 6 * u, seed);
    const path = pathOf(shape);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of shape) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const from = o.from || [(x0 + x1) / 2, (y0 + y1) / 2];
    const l = layer(s.W, s.H), g = l.ctx;
    g.save();
    if (o.view) o.view(g);
    // 颜色：单色或从 from 向外混到 color2
    let fill = o.color;
    if (o.color2) {
      const R = Math.hypot(x1 - x0, y1 - y0) * 0.6;
      const gr = g.createRadialGradient(from[0], from[1], 0, from[0], from[1], R);
      gr.addColorStop(0, o.color);
      gr.addColorStop(1, o.color2);
      fill = gr;
    }
    g.fillStyle = fill;
    g.filter = `blur(${o.soft ?? 1.5 * u}px)`;
    g.fill(path);
    g.filter = 'none';
    // 水迹边：沿边一圈更深，只留在形内
    const edge = o.edge ?? 0.5;
    if (edge > 0) {
      g.save();
      g.clip(path);
      g.strokeStyle = fill;
      g.globalAlpha = edge;
      g.lineWidth = 7 * u;
      g.filter = `blur(${2.5 * u}px)`;
      g.stroke(path);
      g.restore();
    }
    // 洇开：只保留以 from 为心、随进度扩大的不规则圆
    if (pr < 1) {
      const R = Math.hypot(Math.max(from[0] - x0, x1 - from[0]), Math.max(from[1] - y0, y1 - from[1])) * 1.25;
      g.globalCompositeOperation = 'destination-in';
      g.filter = `blur(${6 * u}px)`;
      g.fillStyle = '#000';
      g.fill(spreadPath(from[0], from[1], R * wk.ease.sineOut(pr), seed));
      g.filter = 'none';
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
    // 颗粒沉淀
    const gran = o.granulate ?? 0.35;
    if (gran > 0) {
      g.globalCompositeOperation = 'destination-out';
      g.globalAlpha = gran * 0.6;
      g.drawImage(granules(s.W, s.H, u, seed % 3), 0, 0);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha *= o.alpha ?? 0.55;
    ctx.drawImage(l.canvas, 0, 0);
    ctx.restore();
  };

  /**
   * 渐变平涂：一个矩形区域从上到下由 colors[0] 过渡到 colors[1]（天空、水面），边缘湿润柔和。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {{x:number, y:number, w:number, h:number, colors:string[], alpha?:number, progress?:number, view?:Function, seed?:number, exclude?:number[][][]}} o
   *   progress 从上往下刷下来；exclude 是要留白的多边形（不刷到的地方，如灯塔、礁石）
   */
  wet.gradient = function (ctx, s, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const l = layer(s.W, s.H), g = l.ctx, u = s.u;
    g.save();
    if (o.view) o.view(g);
    const gr = g.createLinearGradient(0, o.y, 0, o.y + o.h);
    o.colors.forEach((c, i) => gr.addColorStop(i / (o.colors.length - 1), c));
    g.fillStyle = gr;
    const yEnd = o.y + o.h * wk.ease.sineOut(pr);
    // 底边是湿的、不齐的
    const n = wk.noise(o.seed ?? 2);
    g.beginPath();
    g.moveTo(o.x, o.y);
    g.lineTo(o.x + o.w, o.y);
    for (let i = 0; i <= 40; i++) {
      const x = o.x + o.w * (1 - i / 40);
      g.lineTo(x, yEnd + n.n1(i * 0.4) * 14 * u);
    }
    g.closePath();
    g.filter = `blur(${10 * u}px)`;
    g.fill();
    g.filter = 'none';
    if (o.exclude) {
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = '#000';
      g.filter = `blur(${1.5 * u}px)`;
      for (const poly of o.exclude) g.fill(pathOf(poly));
      g.filter = 'none';
      g.globalCompositeOperation = 'source-over';
    }
    g.restore();
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 0.2;
    g.drawImage(granules(s.W, s.H, u, 1), 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha *= o.alpha ?? 0.6;
    ctx.drawImage(l.canvas, 0, 0);
    ctx.restore();
  };

  /**
   * 回流水花：未干的颜色里又滴进水，推出一圈带深边的浅色花边（"菜花边"）。画在主画布上。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {{x:number, y:number, r:number, color:string, progress?:number, view?:Function, seed?:number}} o
   */
  wet.bloom = function (ctx, s, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const r = o.r * wk.ease.cubicOut(pr);
    const n = wk.noise(o.seed ?? 4);
    const pts = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      const rr = r * (1 + 0.25 * n.n1(i * 0.5) + 0.1 * Math.sin(i * 2.3));
      pts.push([o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr]);
    }
    ctx.save();
    if (o.view) o.view(ctx);
    const p = pathOf(pts);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = '#FFFFFF';
    ctx.filter = `blur(${3 * s.u}px)`;
    ctx.fill(p);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = o.color;
    ctx.lineWidth = 3 * s.u;
    ctx.filter = `blur(${1.2 * s.u}px)`;
    ctx.stroke(p);
    ctx.restore();
  };

  /**
   * 洒点：一把飞溅的小色点（固定位置，progress 控制出现多少）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {{x:number, y:number, r:number, color:string, n?:number, size?:number, progress?:number, view?:Function, seed?:number}} o
   */
  wet.splatter = function (ctx, s, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const rnd = wk.rng(o.seed ?? 6), n = o.n ?? 30;
    ctx.save();
    if (o.view) o.view(ctx);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = o.color;
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, d = Math.pow(rnd(), 0.6) * o.r, sz = (o.size ?? 4) * s.u * rnd.range(0.3, 1.2);
      if (i / n > pr) continue;
      ctx.globalAlpha = rnd.range(0.35, 0.8);
      ctx.beginPath();
      ctx.arc(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, sz, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  };

  /**
   * 以画内点为中心放大取景的变换函数（传给 wash / gradient 的 view，也可直接作用于主画布）。
   * @param {{W:number,H:number}} s
   * @param {{cx:number, cy:number, zoom:number}} v
   */
  wet.view = function (s, v) {
    return (g) => {
      g.translate(s.W / 2, s.H / 2);
      g.scale(v.zoom, v.zoom);
      g.translate(-v.cx, -v.cy);
    };
  };

  /** 两个取景之间插值（倍数按对数插值）。 */
  wet.blendView = function (a, b, k) {
    return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
  };
})();
