/* 丝网版画 · 风格积木 —— 挂在 wk.screenprint 下。依赖 wk.c2d、wk.post（film-post）。
 * 丝网版画的画面：几种不透明的专色一层层印上去，每层平涂、边缘利落；墨层有不均匀的空点，
 * 版与版之间有一点套色错位；暗部用网点。一层墨由刮板从上往下刮过印出来。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const K = (wk.screenprint = {});

  /** 纸与专色墨（STYLE.md「2. 色彩」） */
  K.palette = { paper: '#F4EDDF', yellow: '#F6C343', orange: '#F08A3C', red: '#E0393E', pink: '#F29BB5', blue: '#2F6DB5', teal: '#2BA59A', black: '#1D1B1A' };
  const P = K.palette;

  /** 纸（缓存）：米色厚纸。每帧第一句。 */
  K.paper = function (ctx, s) {
    ctx.drawImage(C.paper(s.W, s.H, { color: P.paper, seed: 12, fibers: 260, grain: 0.05, mottle: 0.03 }), 0, 0);
  };

  // 墨层纹理：不均匀的空点（白 + alpha），每种墨一张
  function speckle(w, h, u, seed) {
    return C.cached(`sp-speckle:${w}x${h}:${seed}`, w, h, (g) => {
      const r = wk.rng(seed), n = wk.noise(seed);
      g.fillStyle = '#000';
      const cell = Math.max(3, Math.round(6 * u));
      for (let y = 0; y < h; y += cell) for (let x = 0; x < w; x += cell) {
        const v = n.fbm2(x / (w * 0.15), y / (w * 0.15), 3);
        if (r() < 0.06 + Math.max(0, v) * 0.35) { g.globalAlpha = r.range(0.3, 0.9); g.fillRect(x + r() * cell, y + r() * cell, r.range(1, 3) * u, r.range(1, 3) * u); }
      }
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
   * 印一层墨：draw(g) 在离屏层上用任意颜色画出这一版的形（只取形），整层染成 color，
   * 加空点纹理，按刮板进度从上往下露出，带套色错位，以 multiply 印在纸上。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {(g:CanvasRenderingContext2D)=>void} draw
   * @param {{color:string, progress?:number, offset?:number[], seed?:number, opaque?:boolean}} o offset 套色错位（1080p 像素）；opaque 为 true 时用正常合成（不透明墨，如白、黑）
   */
  K.ink = function (ctx, s, draw, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    const l = layer(s.W, s.H), g = l.ctx;
    g.fillStyle = '#000';
    g.strokeStyle = '#000';
    draw(g);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = o.color;
    g.fillRect(0, 0, s.W, s.H);
    g.globalCompositeOperation = 'destination-out';
    g.drawImage(speckle(s.W, s.H, s.u, o.seed ?? 1), 0, 0);
    if (pr < 1) {
      // 刮板：从上往下，边缘有一点墨的拖尾
      const y = s.H * wk.ease.sineInOut(pr);
      g.globalCompositeOperation = 'destination-in';
      const gr = g.createLinearGradient(0, y - 30 * s.u, 0, y);
      gr.addColorStop(0, '#000');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, s.W, y);
      g.globalCompositeOperation = 'source-over';
      g.clearRect(0, y, s.W, s.H - y);
    }
    const [dx, dy] = (o.offset || [0, 0]).map((v) => v * s.u);
    ctx.save();
    ctx.globalCompositeOperation = o.opaque ? 'source-over' : 'multiply';
    ctx.drawImage(l.canvas, dx, dy);
    ctx.restore();
  };

  /** 刮板：一根横跨画面的灰色刮板条，位置随进度从上到下（印刷进行时显示）。 */
  K.squeegee = function (ctx, s, pr) {
    if (pr <= 0 || pr >= 1) return;
    const y = s.H * wk.ease.sineInOut(pr), u = s.u;
    ctx.save();
    ctx.fillStyle = 'rgba(40,40,40,0.85)';
    ctx.fillRect(-10, y - 6 * u, s.W + 20, 14 * u);
    ctx.fillStyle = 'rgba(120,120,120,0.9)';
    ctx.fillRect(-10, y - 30 * u, s.W + 20, 24 * u);
    ctx.restore();
  };

  /**
   * 网点暗部：在 draw 给出的形内铺规则网点（用 wk.post.halftone），点大小随 density。
   * 返回一个可交给 K.ink 的 draw 函数。
   * @param {(g:CanvasRenderingContext2D)=>void} clip 形
   * @param {{x:number, y:number, w:number, h:number, step:number, density:(x:number,y:number)=>number}} o
   */
  K.dots = function (clip, o) {
    return (g) => {
      g.save();
      g.beginPath();
      clip(g);
      g.clip();
      wk.post.halftone(g, { ...o, color: '#000' });
      g.restore();
    };
  };

  /** 粗体字（印成一层墨用）：在 g 上画文字。 */
  K.text = function (g, text, o) {
    g.font = wk.font(o.family || 'Noto Sans SC', Math.round(o.size), o.weight || '900');
    g.textAlign = o.align || 'center';
    g.textBaseline = 'middle';
    g.fillText(text, o.x, o.y);
  };
})();
