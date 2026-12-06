/* 孔版印刷 · 风格积木 —— 挂在 wk.riso 下。依赖 wk.c2d、wk.post（film-post）。
 * 孔版（Risograph）的画面：两三种半透明的荧光油墨（荧光粉、青蓝、黄）叠印，重叠处混出第三色；
 * 墨面颗粒粗、深浅用网点或透明度表现，版间错位明显；纸张从印刷机里一张张送出来。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const R = (wk.riso = {});

  /** 纸与荧光油墨（STYLE.md「2. 色彩」） */
  R.palette = { paper: '#F7F3EC', pink: '#FF48B0', blue: '#0078BF', yellow: '#FFE800', teal: '#00A95C', ink: '#2B2B2B' };

  // 孔版颗粒：较粗的随机点（白 + alpha）
  function grain(w, h, u, seed) {
    return C.cached(`riso-grain:${w}x${h}:${seed}`, w, h, (g) => {
      const q = Math.max(1, Math.round(1.6 * u)), lw = Math.ceil(w / q), lh = Math.ceil(h / q);
      const lo = C.offscreen(lw, lh), img = lo.ctx.createImageData(lw, lh), r = wk.rng(seed);
      for (let i = 0; i < img.data.length; i += 4) { img.data[i + 3] = r() < 0.22 ? Math.floor(r() * 255) : 0; }
      lo.ctx.putImageData(img, 0, 0);
      g.imageSmoothingEnabled = false;
      g.drawImage(lo.canvas, 0, 0, w, h);
    });
  }

  const layers = {};
  function layer(w, h) {
    const k = `${w}x${h}`;
    if (!layers[k]) layers[k] = C.offscreen(w, h);
    const l = layers[k];
    l.ctx.setTransform(1, 0, 0, 1, 0, 0);
    l.ctx.globalCompositeOperation = 'source-over';
    l.ctx.globalAlpha = 1;
    l.ctx.clearRect(0, 0, w, h);
    return l;
  }

  /**
   * 印一版孔版油墨：draw(g) 用黑色画形（可用 globalAlpha 表示浅色、可用 wk.post.halftone 画网点），
   * 整版染成 color，加粗颗粒，按进度从下往上露出（纸张送出），带错位，以 multiply 叠印。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {(g:CanvasRenderingContext2D)=>void} draw
   * @param {{color:string, progress?:number, offset?:number[], seed?:number, alpha?:number}} o
   */
  R.ink = function (ctx, s, draw, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const l = layer(s.W, s.H), g = l.ctx;
    g.fillStyle = '#000';
    g.strokeStyle = '#000';
    draw(g);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = o.color;
    g.fillRect(0, 0, s.W, s.H);
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 0.55;
    g.drawImage(grain(s.W, s.H, s.u, o.seed ?? 1), 0, 0);
    g.globalAlpha = 1;
    if (pr < 1) {
      const y = s.H * (1 - wk.ease.sineInOut(pr));
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, 0, s.W, y);
    }
    const [dx, dy] = (o.offset || [0, 0]).map((v) => v * s.u);
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = o.alpha ?? 0.92;
    ctx.drawImage(l.canvas, dx, dy);
    ctx.restore();
  };

  /** 纸（缓存）。每帧第一句（或画在纸张变换里）。 */
  R.paper = function (ctx, s) {
    ctx.drawImage(C.paper(s.W, s.H, { color: R.palette.paper, seed: 21, fibers: 160, grain: 0.04, mottle: 0.02 }), 0, 0);
  };

  /**
   * 渐变网点：在矩形内从 d0 到 d1（上到下）渐变密度的网点（画在 g 上）。
   * @param {CanvasRenderingContext2D} g
   * @param {{x:number, y:number, w:number, h:number, step:number, d0:number, d1:number, angle?:number}} o
   */
  R.gradientDots = function (g, o) {
    wk.post.halftone(g, { x: o.x, y: o.y, w: o.w, h: o.h, step: o.step, angle: o.angle ?? 0.26, density: (x, y) => wk.lerp(o.d0, o.d1, (y - o.y) / o.h) });
  };

  /** 叶片形（龟背竹式的大叶，带几道裂口），画在 g 上（填充）。 */
  R.leaf = function (g, cx, cy, S, rot) {
    g.save();
    g.translate(cx, cy);
    g.rotate(rot);
    g.beginPath();
    g.moveTo(0, S);
    g.bezierCurveTo(-S * 1.1, S * 0.5, -S * 0.9, -S * 0.9, 0, -S);
    g.bezierCurveTo(S * 0.9, -S * 0.9, S * 1.1, S * 0.5, 0, S);
    g.fill();
    g.globalCompositeOperation = 'destination-out';
    g.lineWidth = S * 0.07;
    g.lineCap = 'round';
    for (const [a, l] of [[-0.9, 0.85], [-0.5, 0.9], [-0.1, 0.9], [0.3, 0.85], [0.7, 0.8]]) for (const side of [-1, 1]) {
      g.beginPath(); g.moveTo(side * S * 0.08, a * S * 0.8); g.lineTo(side * S * l, a * S * 0.8 + S * 0.28); g.stroke();
    }
    g.beginPath(); g.moveTo(0, S); g.lineTo(0, -S * 0.9); g.lineWidth = S * 0.04; g.stroke();
    g.restore();
  };

  /** 粗体字（作为一版墨的形）。 */
  R.text = function (g, text, o) {
    g.font = wk.font(o.family || 'Noto Sans SC', Math.round(o.size), o.weight || '900');
    g.textAlign = o.align || 'left';
    g.textBaseline = 'alphabetic';
    g.fillText(text, o.x, o.y);
  };

  /**
   * 送纸：整张纸页从印刷机出纸口（画面下方）送出的位移与倾斜，k 0→1。返回变换函数。
   * @param {{W:number,H:number}} s @param {number} k
   */
  R.feed = function (s, k) {
    const e = wk.ease.cubicOut(wk.clamp(k));
    return (ctx) => { ctx.translate(0, (1 - e) * s.H * 1.05); ctx.rotate((1 - e) * -0.04); };
  };
})();
