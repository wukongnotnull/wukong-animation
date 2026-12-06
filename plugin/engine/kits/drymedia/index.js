/* drymedia 工具包 —— 挂在 wk.dry 下。依赖 wk.c2d（canvas2d）。
 * 干性画材（铅笔、炭笔、粉笔、蜡笔）的共同点：笔触落在有"齿"的纸面上，凸起处吃色、凹处留白。
 * 用法：一组笔触画在同一张离屏层上，画完统一挖掉纸齿、再按混合模式叠到画面：
 *   wk.dry.paint(ctx, s, { grain: 0.5, blend: 'multiply' }, (g) => {
 *     wk.dry.line(g, pts, { width: 2 * s.u, color: '#333' });
 *     wk.dry.hatch(g, poly, { angle: 0.8, spacing: 7 * s.u, width: 1.4 * s.u, color: '#444' });
 *   });
 * 规则：随机性只来自 seed；所有函数是 t 的纯函数（progress 由调用方给出）。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const dry = (wk.dry = {});

  /**
   * 纸齿纹理（缓存）：白色 + alpha 表示"凹处"，alpha 越大越不吃色。
   * @param {number} w @param {number} h
   * @param {{scale?: number, seed?: number, streak?: number}} [o] scale 齿的粗细（像素），streak 0..1 纹理拉长成横向纤维的程度
   * @returns {HTMLCanvasElement}
   */
  dry.tooth = function (w, h, o = {}) {
    const scale = o.scale ?? 2, seed = o.seed ?? 1, streak = o.streak ?? 0;
    return C.cached(`dry-tooth:${w}x${h}:${scale}:${seed}:${streak}`, w, h, (g) => {
      const n = wk.noise(seed);
      const lw = Math.ceil(w / scale), lh = Math.ceil(h / scale);
      const lo = C.offscreen(lw, lh);
      const img = lo.ctx.createImageData(lw, lh);
      for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) {
        const v = n.n2(x * (0.9 - 0.7 * streak), y * 0.9) * 0.6 + n.n2(x * 0.23, y * 0.23) * 0.4;
        const i = (y * lw + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = Math.max(0, Math.min(255, (v + 0.15) * 300));
      }
      lo.ctx.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = true;
      g.drawImage(lo.canvas, 0, 0, w, h);
    });
  };

  /**
   * 画纸 / 画板背景（缓存）：底色 + 齿纹明暗 + 可选四边暗角。每帧第一句。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{color:string, tooth?:number, toothColor?:string, scale?:number, vignette?:number, seed?:number}} o
   *   tooth 齿纹在背景上的可见度 0..1；toothColor 齿纹颜色（深色纸用浅色）
   */
  dry.surface = function (ctx, s, o) {
    const key = `dry-surface:${s.W}x${s.H}:${o.color}:${o.tooth ?? 0.15}:${o.toothColor || ''}:${o.scale ?? 2}:${o.vignette ?? 0.2}:${o.seed ?? 1}`;
    const img = C.cached(key, s.W, s.H, (g, w, h) => {
      g.fillStyle = o.color;
      g.fillRect(0, 0, w, h);
      const t = dry.tooth(w, h, { scale: (o.scale ?? 2) * s.u, seed: o.seed ?? 1 });
      const tint = C.offscreen(w, h);
      tint.ctx.drawImage(t, 0, 0);
      tint.ctx.globalCompositeOperation = 'source-in';
      tint.ctx.fillStyle = o.toothColor || '#000';
      tint.ctx.fillRect(0, 0, w, h);
      g.globalAlpha = o.tooth ?? 0.15;
      g.drawImage(tint.canvas, 0, 0);
      g.globalAlpha = 1;
      const vg = o.vignette ?? 0.2;
      if (vg > 0) {
        const r = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.hypot(w, h) * 0.6);
        r.addColorStop(0, 'rgba(0,0,0,0)');
        r.addColorStop(1, `rgba(0,0,0,${vg})`);
        g.fillStyle = r;
        g.fillRect(0, 0, w, h);
      }
    });
    ctx.drawImage(img, 0, 0);
  };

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
   * 画一组干性笔触：draw(g) 在离屏层上画，画完挖掉纸齿，再按 blend 叠到 ctx。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {object} o
   * @param {number} [o.grain=0.5]   纸齿挖掉的强度 0..1（越大越"干"、颗粒越粗）
   * @param {number} [o.scale=2]     纸齿粗细（1080p 像素）
   * @param {string} [o.blend='multiply'] 深色画材用 multiply；浅色画材在深底上用 'source-over' 或 'screen'
   * @param {number} [o.alpha=1]
   * @param {(g:CanvasRenderingContext2D)=>void} [o.view] 取景变换（作用在 g 上）
   * @param {number} [o.seed=1]
   * @param {(g:CanvasRenderingContext2D)=>void} draw
   */
  dry.paint = function (ctx, s, o, draw) {
    const l = layer(s.W, s.H);
    const g = l.ctx;
    g.save();
    if (o.view) o.view(g);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    draw(g);
    g.restore();
    const grain = o.grain ?? 0.5;
    if (grain > 0) {
      g.globalCompositeOperation = 'destination-out';
      g.globalAlpha = Math.min(1, grain);
      g.drawImage(dry.tooth(s.W, s.H, { scale: (o.scale ?? 2) * s.u, seed: o.seed ?? 1, streak: o.streak ?? 0 }), 0, 0);
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
    ctx.save();
    ctx.globalCompositeOperation = o.blend || 'multiply';
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.drawImage(l.canvas, 0, 0);
    ctx.restore();
  };

  /**
   * 一根手绘线：沿路径画 passes 道略错开的细线（像笔尖来回走），线宽随压力起伏、两端收尖，按 progress 画出。
   * 画在 dry.paint 的回调里。
   * @param {CanvasRenderingContext2D} g
   * @param {number[][]} pts 控制点（会被平滑）
   * @param {object} o
   * @param {number} o.width          线宽（像素）
   * @param {string} o.color
   * @param {number} [o.alpha=0.85]
   * @param {number} [o.progress=1]
   * @param {number} [o.passes=2]     叠几道
   * @param {number} [o.wobble=0.6]   手抖幅度（像素，相对线宽）
   * @param {number[]} [o.taper=[0.15,0.25]] 起笔 / 收笔收尖的长度比例
   * @param {number} [o.seed=1]
   */
  dry.line = function (g, pts, o) {
    const pr = o.progress ?? 1;
    if (pr <= 0 || pts.length < 2) return;
    const path = C.smoothPath(pts, 2);
    const end = path.total * pr;
    const r = wk.rng(o.seed ?? 1);
    const n = wk.noise(o.seed ?? 1);
    const passes = o.passes ?? 2;
    const [t0, t1] = o.taper || [0.15, 0.25];
    g.strokeStyle = C.rgba(o.color, o.alpha ?? 0.85);
    for (let p = 0; p < passes; p++) {
      const off = r.range(-1, 1) * (o.wobble ?? 0.6) * o.width;
      const ph = r() * 100;
      let prev = null;
      for (let i = 0; i < path.pts.length; i++) {
        const l = path.len[i];
        if (l > end) break;
        const q = l / path.total;
        const [x, y] = path.pts[i];
        const [x2, y2] = path.pts[Math.min(path.pts.length - 1, i + 1)];
        const dx = x2 - x, dy = y2 - y, d = Math.hypot(dx, dy) || 1;
        const w = n.n1(l / (40 * o.width) + ph) * 0.35 * o.width + off;
        const px = x - (dy / d) * w, py = y + (dx / d) * w;
        if (prev) {
          const taper = Math.min(1, q / Math.max(1e-3, t0), (1 - q) / Math.max(1e-3, t1));
          g.lineWidth = Math.max(0.3, o.width * (0.35 + 0.65 * taper) * (0.85 + 0.3 * n.n1(l / 30 + p)));
          g.beginPath();
          g.moveTo(prev[0], prev[1]);
          g.lineTo(px, py);
          g.stroke();
        }
        prev = [px, py];
      }
    }
  };

  /**
   * 排线：在多边形内画一组平行短线（可交叉），按 progress 一根根画出。画在 dry.paint 的回调里。
   * @param {CanvasRenderingContext2D} g
   * @param {number[][]|Path2D} shape 多边形点或路径
   * @param {object} o
   * @param {number} o.angle          排线方向（弧度）
   * @param {number} o.spacing        线距（像素）
   * @param {number} o.width          线宽（像素）
   * @param {string} o.color
   * @param {number} [o.alpha=0.7]
   * @param {number} [o.progress=1]
   * @param {number} [o.cross=0]      交叉排线的比例 0..1（第二层，与第一层成约 70°）
   * @param {number[]} [o.bounds]     [x, y, w, h] 排线覆盖范围，默认按多边形算
   * @param {number} [o.seed=1]
   */
  dry.hatch = function (g, shape, o) {
    const pr = o.progress ?? 1;
    if (pr <= 0) return;
    const path = shape instanceof Path2D ? shape : polyPath(shape);
    let [bx, by, bw, bh] = o.bounds || (shape instanceof Path2D ? [0, 0, g.canvas.width, g.canvas.height] : bbox(shape));
    const cx = bx + bw / 2, cy = by + bh / 2, R = Math.hypot(bw, bh) / 2;
    const r = wk.rng(o.seed ?? 1);
    g.save();
    g.clip(path);
    g.strokeStyle = C.rgba(o.color, o.alpha ?? 0.7);
    const layers = [[o.angle, 1], ...((o.cross ?? 0) > 0 ? [[o.angle + 1.2, o.cross]] : [])];
    layers.forEach(([a, share], li) => {
      const ca = Math.cos(a), sa = Math.sin(a);
      const count = Math.ceil((2 * R) / o.spacing);
      const shown = Math.floor(count * wk.clamp((pr - li * 0.4) / (1 - li * 0.4)) * share);
      for (let i = 0; i < shown; i++) {
        const k = i * (1 / share);
        const d = -R + ((k * o.spacing) % (2 * R)) + r.range(-0.25, 0.25) * o.spacing;
        const half = R * r.range(0.85, 1.05);
        const x0 = cx - sa * d - ca * half, y0 = cy + ca * d - sa * half;
        const x1 = cx - sa * d + ca * half, y1 = cy + ca * d + sa * half;
        g.lineWidth = o.width * r.range(0.7, 1.2);
        g.beginPath();
        g.moveTo(x0, y0);
        g.quadraticCurveTo((x0 + x1) / 2 + r.range(-1, 1) * o.spacing * 0.3, (y0 + y1) / 2 + r.range(-1, 1) * o.spacing * 0.3, x1, y1);
        g.stroke();
      }
    });
    g.restore();
  };

  /**
   * 涂抹：多边形内一片柔边的色块（手指揉开的石墨、炭粉、粉笔灰）。画在 dry.paint 的回调里。
   * @param {CanvasRenderingContext2D} g
   * @param {number[][]|Path2D} shape
   * @param {{color:string, alpha?:number, blur?:number, progress?:number}} o blur 柔边半径（像素）
   */
  dry.smudge = function (g, shape, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const path = shape instanceof Path2D ? shape : polyPath(shape);
    g.save();
    g.filter = `blur(${o.blur ?? 6}px)`;
    g.fillStyle = C.rgba(o.color, (o.alpha ?? 0.35) * wk.ease.sineInOut(pr));
    g.fill(path);
    g.restore();
  };

  /**
   * 涂色：在多边形内来回之字形地涂（蜡笔、彩铅填色），按 progress 从一端涂到另一端。画在 dry.paint 的回调里。
   * @param {CanvasRenderingContext2D} g
   * @param {number[][]} poly
   * @param {object} o
   * @param {string} o.color
   * @param {number} o.width          笔宽（像素）
   * @param {number} [o.angle=0.5]    涂的方向（弧度）
   * @param {number} [o.spacing]      来回间距，默认 width × 0.8
   * @param {number} [o.alpha=0.85]
   * @param {number} [o.progress=1]
   * @param {number} [o.seed=1]
   */
  dry.scribble = function (g, poly, o) {
    const pr = o.progress ?? 1;
    if (pr <= 0) return;
    const [bx, by, bw, bh] = bbox(poly);
    const cx = bx + bw / 2, cy = by + bh / 2, R = Math.hypot(bw, bh) / 2;
    const a = o.angle ?? 0.5, ca = Math.cos(a), sa = Math.sin(a);
    const sp = o.spacing ?? o.width * 0.8;
    const r = wk.rng(o.seed ?? 1);
    const pts = [];
    for (let d = -R, k = 0; d <= R; d += sp, k++) {
      const side = k % 2 ? 1 : -1;
      const half = R * r.range(0.9, 1.05);
      pts.push([cx - sa * d + ca * half * side, cy + ca * d + sa * half * side]);
    }
    const n = Math.max(2, Math.ceil(pts.length * pr));
    g.save();
    g.clip(polyPath(poly));
    g.strokeStyle = C.rgba(o.color, o.alpha ?? 0.85);
    g.lineWidth = o.width;
    g.beginPath();
    pts.slice(0, n).forEach(([x, y], i) => (i ? g.lineTo(x + r.range(-1, 1) * sp * 0.2, y + r.range(-1, 1) * sp * 0.2) : g.moveTo(x, y)));
    g.stroke();
    g.restore();
  };

  /** 多边形 → Path2D（经过平滑）。 */
  function polyPath(pts) {
    const p = new Path2D();
    const sm = C.smoothPath([...pts, pts[0], pts[1]], 3).pts;
    sm.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    p.closePath();
    return p;
  }
  dry.polyPath = polyPath;

  function bbox(pts) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return [x0, y0, x1 - x0, y1 - y0];
  }
  dry.bbox = bbox;

  /**
   * 椭圆的点列（画杯口、瓶身等），可只取一段弧。
   * @param {number} cx @param {number} cy @param {number} rx @param {number} ry
   * @param {number} [a0=0] @param {number} [a1=2π] @param {number} [n=40]
   * @returns {number[][]}
   */
  dry.ellipsePts = function (cx, cy, rx, ry, a0 = 0, a1 = Math.PI * 2, n = 40) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n;
      out.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
    }
    return out;
  };

  /**
   * 以画内点为中心放大取景的变换函数（传给 dry.paint 的 view，也可直接作用于主画布）。
   * @param {{W:number,H:number}} s
   * @param {{cx:number, cy:number, zoom:number}} v
   * @returns {(g:CanvasRenderingContext2D)=>void}
   */
  dry.view = function (s, v) {
    return (g) => {
      g.translate(s.W / 2, s.H / 2);
      g.scale(v.zoom, v.zoom);
      g.translate(-v.cx, -v.cy);
    };
  };

  /** 两个取景之间插值（倍数按对数插值，推拉速度均匀）。 */
  dry.blendView = function (a, b, k) {
    return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
  };
})();
