/* film-post 工具包 —— 挂在 wk.post 下。依赖 wk.c2d（canvas2d）。
 * 通用后期：在一帧画完之后叠加的效果——调色（黑白、褐色、褪色）、胶片颗粒、划痕与尘点、
 * 亮度闪烁、片门抖动、暗角、遮幅、扫描线与荧光、网点、套色错位。
 * 用法：镜头 render 的最后调用（颗粒、划痕按帧号 s.frame 选种子，同一帧结果固定）：
 *   wk.post.tone(ctx, s, { mode: 'sepia', amount: 0.8 });
 *   wk.post.grain(ctx, s, { amount: 0.25 });
 *   wk.post.vignette(ctx, s, { amount: 0.5 });
 * 规则：随机性只来自 seed 与帧号；同一帧号同一结果。尺寸为实际像素（参数里另收 s.u 的地方会注明）。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const post = (wk.post = {});

  const scratch = {};
  function copyOf(ctx, s) {
    const k = `${s.W}x${s.H}`;
    if (!scratch[k]) scratch[k] = C.offscreen(s.W, s.H);
    const l = scratch[k];
    l.ctx.setTransform(1, 0, 0, 1, 0, 0);
    l.ctx.globalCompositeOperation = 'copy';
    l.ctx.filter = 'none';
    l.ctx.globalAlpha = 1;
    l.ctx.drawImage(ctx.canvas, 0, 0);
    l.ctx.globalCompositeOperation = 'source-over';
    return l.canvas;
  }

  /**
   * 调色：把当前画面整体转成黑白 / 褐色 / 褪色 / 冷调，可调对比度与亮度。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {{mode?:'mono'|'sepia'|'faded'|'cool'|'none', amount?:number, contrast?:number, brightness?:number, saturate?:number}} [o]
   */
  post.tone = function (ctx, s, o = {}) {
    const a = o.amount ?? 1;
    const parts = [];
    if (o.mode === 'mono') parts.push(`grayscale(${a})`);
    if (o.mode === 'sepia') parts.push(`sepia(${a})`);
    if (o.mode === 'faded') parts.push(`saturate(${1 - 0.45 * a})`, `sepia(${0.25 * a})`);
    if (o.mode === 'cool') parts.push(`saturate(${1 - 0.3 * a})`, `hue-rotate(${-12 * a}deg)`);
    if (o.saturate !== undefined) parts.push(`saturate(${o.saturate})`);
    if (o.contrast !== undefined) parts.push(`contrast(${o.contrast})`);
    if (o.brightness !== undefined) parts.push(`brightness(${o.brightness})`);
    if (!parts.length) return;
    const src = copyOf(ctx, s);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'copy';
    ctx.filter = parts.join(' ');
    ctx.drawImage(src, 0, 0);
    ctx.restore();
    if (o.mode === 'faded') {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'lighten';
      ctx.fillStyle = `rgba(40,30,25,${0.35 * a})`;
      ctx.fillRect(0, 0, s.W, s.H);
      ctx.restore();
    }
  };

  // 颗粒纹理：几张不同种子的噪声贴图，按帧号轮换
  function grainTile(w, h, seed) {
    return C.cached(`post-grain:${w}x${h}:${seed}`, w, h, (g) => {
      const img = g.createImageData(w, h);
      const r = wk.rng(seed);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.floor(r() * 255);
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
  }

  /**
   * 胶片颗粒：每帧不同的细噪点，以 overlay 叠加。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number,frame:number}} s
   * @param {{amount?:number, size?:number, seed?:number}} [o] amount 0..1；size 颗粒大小（1080p 像素）
   */
  post.grain = function (ctx, s, o = {}) {
    const size = Math.max(1, (o.size ?? 1.6) * s.u);
    const tw = Math.ceil(s.W / size / 2), th = Math.ceil(s.H / size / 2);
    const tile = grainTile(tw, th, (o.seed ?? 7) * 31 + ((s.frame ?? 0) % 6));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = o.amount ?? 0.25;
    ctx.imageSmoothingEnabled = false;
    const tx = tw * size, ty = th * size;
    for (let y = 0; y < s.H; y += ty) for (let x = 0; x < s.W; x += tx) ctx.drawImage(tile, x, y, tx, ty);
    ctx.restore();
  };

  /**
   * 划痕与尘点：每帧随机的几道竖向细划痕和几个尘点 / 毛发（按帧号取种子）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number,frame:number}} s
   * @param {{scratches?:number, dust?:number, color?:string, alpha?:number, seed?:number}} [o] color 默认白（负片划痕）；'#000' 为黑尘
   */
  post.damage = function (ctx, s, o = {}) {
    const r = wk.rng(((o.seed ?? 3) * 977 + (s.frame ?? 0) * 131) >>> 0);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.strokeStyle = o.color || 'rgba(255,255,255,1)';
    ctx.fillStyle = o.color || 'rgba(255,255,255,1)';
    const n = Math.round((o.scratches ?? 1.5) * (0.5 + r()));
    for (let i = 0; i < n; i++) {
      const x = r() * s.W;
      ctx.globalAlpha = (o.alpha ?? 0.5) * r.range(0.3, 1);
      ctx.lineWidth = r.range(0.6, 1.8) * s.u;
      ctx.beginPath();
      ctx.moveTo(x, r() * s.H * 0.3);
      ctx.lineTo(x + r.range(-4, 4) * s.u, s.H - r() * s.H * 0.3);
      ctx.stroke();
    }
    const d = Math.round((o.dust ?? 4) * r());
    for (let i = 0; i < d; i++) {
      ctx.globalAlpha = (o.alpha ?? 0.5) * r.range(0.4, 1);
      const x = r() * s.W, y = r() * s.H;
      if (r() < 0.3) {
        ctx.lineWidth = 1.2 * s.u;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + r.range(-20, 20) * s.u, y + r.range(-20, 20) * s.u, x + r.range(-30, 30) * s.u, y + r.range(-30, 30) * s.u);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, r.range(1, 4) * s.u, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  };

  /**
   * 亮度闪烁：老放映机的明暗起伏（平滑噪声，幅度小）。返回本帧的亮度倍数（也会直接叠加）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,gt:number}} s
   * @param {{amount?:number, speed?:number, seed?:number}} [o] amount 亮度起伏幅度（0.05 约 ±5%）
   * @returns {number}
   */
  post.flicker = function (ctx, s, o = {}) {
    const n = wk.noise(o.seed ?? 5);
    const k = 1 + (o.amount ?? 0.05) * n.n1((s.gt ?? 0) * (o.speed ?? 9));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (k < 1) { ctx.fillStyle = `rgba(0,0,0,${1 - k})`; ctx.fillRect(0, 0, s.W, s.H); } else { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,255,255,${(k - 1) * 0.6})`; ctx.fillRect(0, 0, s.W, s.H); }
    ctx.restore();
    return k;
  };

  /**
   * 片门抖动：返回本帧的整体偏移 [dx, dy]（像素），在 render 开头 ctx.translate 用。
   * @param {{u:number, gt:number}} s
   * @param {{amount?:number, seed?:number}} [o] amount 抖动幅度（1080p 像素）
   * @returns {number[]}
   */
  post.weave = function (s, o = {}) {
    const n = wk.noise(o.seed ?? 9), a = (o.amount ?? 2) * s.u, t = s.gt ?? 0;
    return [n.n1(t * 3.1) * a * 0.6, n.n1(t * 2.3 + 40) * a];
  };

  /**
   * 暗角：四周压暗（圆形渐变）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {{amount?:number, color?:string, inner?:number}} [o] inner 不受影响的中心半径比例
   */
  post.vignette = function (ctx, s, o = {}) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const g = ctx.createRadialGradient(s.W / 2, s.H / 2, Math.min(s.W, s.H) * (o.inner ?? 0.35), s.W / 2, s.H / 2, Math.hypot(s.W, s.H) * 0.55);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    const c = o.color || '0,0,0';
    g.addColorStop(1, `rgba(${c},${o.amount ?? 0.5})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s.W, s.H);
    ctx.restore();
  };

  /**
   * 遮幅：上下黑边（宽银幕）或四角圆角片框（老片）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{ratio?:number, round?:number, color?:string}} o ratio 画面宽高比（如 2.39，给出则加上下黑边）；round 片框圆角半径（1080p 像素）
   */
  post.matte = function (ctx, s, o = {}) {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = o.color || '#000';
    if (o.ratio) {
      const h = s.W / o.ratio, bar = Math.max(0, (s.H - h) / 2);
      ctx.fillRect(0, 0, s.W, bar);
      ctx.fillRect(0, s.H - bar, s.W, bar);
    }
    if (o.round) {
      const r = o.round * s.u;
      ctx.beginPath();
      ctx.rect(0, 0, s.W, s.H);
      ctx.roundRect(r * 0.3, r * 0.3, s.W - r * 0.6, s.H - r * 0.6, r);
      ctx.fill('evenodd');
    }
    ctx.restore();
  };

  /**
   * 扫描线与荧光：CRT 的水平细线、轻微的整体发光（bloom 近似）与四角压暗。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{lines?:number, glow?:number, spacing?:number}} [o] lines 扫描线深浅 0..1；glow 发光强度 0..1
   */
  post.crt = function (ctx, s, o = {}) {
    const glow = o.glow ?? 0.35;
    if (glow > 0) {
      const src = copyOf(ctx, s);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = glow;
      ctx.filter = `blur(${6 * s.u}px)`;
      ctx.drawImage(src, 0, 0);
      ctx.restore();
    }
    const sp = Math.max(2, Math.round((o.spacing ?? 3) * s.u));
    const tile = C.cached(`post-scan:${sp}:${o.lines ?? 0.35}`, 4, sp, (g) => {
      g.fillStyle = `rgba(0,0,0,${o.lines ?? 0.35})`;
      g.fillRect(0, 0, 4, Math.max(1, Math.floor(sp / 2)));
    });
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = ctx.createPattern(tile, 'repeat');
    ctx.fillRect(0, 0, s.W, s.H);
    ctx.restore();
    post.vignette(ctx, s, { amount: 0.55, inner: 0.3 });
  };

  /**
   * 网点：把一个形（或整个区域）用规则的圆点网格表现，点的大小随 density(x, y) 0..1 变化。
   * 画在调用方给定的 ctx 上（颜色为 fillStyle）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, step:number, angle?:number, density:(x:number,y:number)=>number, color?:string}} o
   */
  post.halftone = function (ctx, o) {
    const a = o.angle ?? Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a);
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2, R = Math.hypot(o.w, o.h) / 2;
    ctx.save();
    if (o.color) ctx.fillStyle = o.color;
    ctx.beginPath();
    for (let j = -R; j <= R; j += o.step) for (let i = -R; i <= R; i += o.step) {
      const x = cx + i * ca - j * sa, y = cy + i * sa + j * ca;
      if (x < o.x || x > o.x + o.w || y < o.y || y > o.y + o.h) continue;
      const d = wk.clamp(o.density(x, y));
      if (d <= 0.02) continue;
      const r = (o.step / 2) * Math.sqrt(d) * 1.15;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  };

  /**
   * 套色错位：把当前画面的红、蓝通道各自偏移一点（印刷或老镜头的色差）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{dx?:number, dy?:number, alpha?:number}} [o] 偏移（1080p 像素）
   */
  post.misregister = function (ctx, s, o = {}) {
    const src = copyOf(ctx, s), dx = (o.dx ?? 3) * s.u, dy = (o.dy ?? 1.5) * s.u;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = o.alpha ?? 0.35;
    ctx.drawImage(src, dx, dy);
    ctx.drawImage(src, -dx, -dy);
    ctx.restore();
  };

  /**
   * 纸 / 布底纹叠加：把一张缓存的纸纹以 multiply 叠到整个画面（印刷品质感）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {{color?:string, alpha?:number, seed?:number}} [o]
   */
  post.paper = function (ctx, s, o = {}) {
    const img = C.paper(s.W, s.H, { color: o.color || '#F3EEE2', seed: o.seed ?? 4, fibers: 200, grain: 0.06, mottle: 0.03 });
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  };
})();
