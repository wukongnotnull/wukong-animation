/* 剪纸 · 风格积木 —— 挂在 wk.jianzhi 下。依赖 wk.c2d（canvas2d）。
 * 剪纸的画面只有两样东西：一张红纸，和纸上剪掉的洞。这里的每个纹样都是"先铺红纸、再挖洞"，
 * 最后整张纸带一点投影贴到窗纸上。尺寸按 1080p 设计，传 u: s.u 换算。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const J = (wk.jianzhi = {});

  /** 红纸 + 窗纸（STYLE.md「2. 色彩」） */
  J.palette = {
    red: '#C4161C', // 大红纸
    redDeep: '#8F0E14', // 纸背阴面、投影里的红
    window: '#F2E4C8', // 窗纸
    windowGlow: '#FFF4DC', // 窗纸透光处
    lattice: '#6B3A22', // 窗棂
    gold: '#D9A441', // 洒金点缀
    shadow: 'rgba(70, 20, 10, 0.32)',
  };
  const P = J.palette;

  // 共享的离屏层：同一尺寸只建一张，每次用前清空
  const scratch = {};
  function layer(w, h, slot = 'a') {
    const k = `${slot}:${w}x${h}`;
    if (!scratch[k]) scratch[k] = C.offscreen(w, h);
    const l = scratch[k];
    l.ctx.setTransform(1, 0, 0, 1, 0, 0);
    l.ctx.globalCompositeOperation = 'source-over';
    l.ctx.globalAlpha = 1;
    l.ctx.clearRect(0, 0, w, h);
    return l;
  }

  // ───────────── 窗纸 · 技法「窗纸」 ─────────────

  /**
   * 窗纸背景（缓存）：暖米色纸纹 + 中央透光 + 可选窗棂。每帧第一句。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{lattice?: boolean, seed?: number}} [o]
   */
  J.window = function (ctx, s, o = {}) {
    const lat = o.lattice !== false;
    const img = C.cached(`jianzhi-window:${s.W}x${s.H}:${lat}:${o.seed ?? 5}`, s.W, s.H, (g, w, h) => {
      g.drawImage(C.paper(w, h, { color: P.window, seed: o.seed ?? 5, fibers: 0.6 }), 0, 0);
      const glow = g.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, Math.hypot(w, h) * 0.55);
      glow.addColorStop(0, C.rgba(P.windowGlow, 0.7));
      glow.addColorStop(0.6, C.rgba(P.windowGlow, 0));
      glow.addColorStop(1, 'rgba(90,50,20,0.28)');
      g.fillStyle = glow;
      g.fillRect(0, 0, w, h);
      if (lat) {
        // 窗棂：四周一圈木框 + 角上回纹
        const u = s.u, b = 26 * u;
        g.fillStyle = P.lattice;
        g.fillRect(0, 0, w, b);
        g.fillRect(0, h - b, w, b);
        g.fillRect(0, 0, b, h);
        g.fillRect(w - b, 0, b, h);
        g.strokeStyle = P.lattice;
        g.lineWidth = 8 * u;
        const c = 120 * u;
        for (const [x, y, sx, sy] of [[b, b, 1, 1], [w - b, b, -1, 1], [b, h - b, 1, -1], [w - b, h - b, -1, -1]]) {
          g.beginPath();
          g.moveTo(x + sx * c, y + sy * 4 * u);
          g.lineTo(x + sx * c, y + sy * c * 0.55);
          g.lineTo(x + sx * c * 0.55, y + sy * c * 0.55);
          g.lineTo(x + sx * c * 0.55, y + sy * c);
          g.lineTo(x + sy * 0 + sx * 4 * u, y + sy * c);
          g.stroke();
        }
      }
    });
    ctx.drawImage(img, 0, 0);
  };

  // ───────────── 纸与洞 · 技法「贴纸」 ─────────────

  /**
   * 把一张剪好的纸贴到画面上：shape 画出纸形（填充），holes 画出要剪掉的洞（填充即挖掉）。
   * 纸带投影；lift 越大纸离窗越远（投影越偏、越虚）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {(g:CanvasRenderingContext2D)=>void} shape
   * @param {(g:CanvasRenderingContext2D)=>void} [holes]
   * @param {{color?:string, lift?:number, alpha?:number}} [o]
   */
  J.sheet = function (ctx, s, shape, holes, o = {}) {
    const l = layer(s.W, s.H);
    const g = l.ctx;
    g.fillStyle = o.color || P.red;
    shape(g);
    if (holes) {
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = '#000';
      g.strokeStyle = '#000';
      holes(g);
      g.globalCompositeOperation = 'source-over';
    }
    const lift = o.lift ?? 1;
    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.shadowColor = P.shadow;
    ctx.shadowBlur = (4 + 10 * lift) * s.u;
    ctx.shadowOffsetX = (2 + 6 * lift) * s.u;
    ctx.shadowOffsetY = (3 + 9 * lift) * s.u;
    ctx.drawImage(l.canvas, 0, 0);
    ctx.restore();
  };

  // ───────────── 基本纹 · 技法「锯齿纹」「月牙纹」 ─────────────

  /**
   * 锯齿纹：沿折线排一列细长三角形洞（剪纸最典型的"毛刺"）。
   * @param {CanvasRenderingContext2D} g  挖洞用的层（J.sheet 的 holes 回调参数）
   * @param {number[][]} pts 中线
   * @param {{depth:number, step:number, side?:number}} o depth 齿高，step 齿距，side 1/-1 齿朝哪侧
   */
  J.sawtooth = function (g, pts, o) {
    const path = C.smoothPath(pts, 1);
    const side = o.side ?? 1;
    for (let l = o.step / 2; l < path.total - o.step / 2; l += o.step) {
      const i = path.len.findIndex((v) => v >= l);
      if (i <= 0 || i >= path.pts.length - 1) continue;
      const [x, y] = path.pts[i];
      const [x1, y1] = path.pts[i - 1], [x2, y2] = path.pts[i + 1];
      const dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
      const tx = dx / d, ty = dy / d, nx = -ty * side, ny = tx * side;
      const hw = o.step * 0.32;
      g.beginPath();
      g.moveTo(x - tx * hw, y - ty * hw);
      g.lineTo(x + tx * hw, y + ty * hw);
      g.lineTo(x + nx * o.depth, y + ny * o.depth);
      g.closePath();
      g.fill();
    }
  };

  /**
   * 月牙纹：一个弯月形的洞。
   * @param {CanvasRenderingContext2D} g
   * @param {number} x @param {number} y @param {number} r  外圆
   * @param {number} [angle=0] 月牙开口朝向（弧度）
   * @param {number} [thick=0.35] 月牙粗细（相对 r）
   */
  J.crescent = function (g, x, y, r, angle = 0, thick = 0.35) {
    const off = r * thick;
    g.beginPath();
    g.arc(x, y, r, angle + Math.PI * 0.18, angle + Math.PI * 1.82);
    g.arc(x - Math.cos(angle) * off, y - Math.sin(angle) * off, r * 0.82, angle + Math.PI * 1.7, angle + Math.PI * 0.3, true);
    g.closePath();
    g.fill();
  };

  /** 水滴形洞（花瓣洞）：尖朝 angle 方向。 */
  J.drop = function (g, x, y, len, wid, angle) {
    const ca = Math.cos(angle), sa = Math.sin(angle);
    const P2 = (a, b) => [x + a * ca - b * sa, y + a * sa + b * ca];
    g.beginPath();
    g.moveTo(...P2(len, 0));
    g.bezierCurveTo(...P2(len * 0.5, wid), ...P2(-len * 0.1, wid * 0.9), ...P2(0, 0));
    g.bezierCurveTo(...P2(-len * 0.1, -wid * 0.9), ...P2(len * 0.5, -wid), ...P2(len, 0));
    g.fill();
  };

  // ───────────── 团花窗花 · 技法「团花」「展开」 ─────────────

  /**
   * 团花：折成 2n 层剪出来的圆形窗花（左右镜像、n 向旋转对称）。
   * unfold 0→1：从折叠的一瓣扇形逐层展开到整圆。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s 镜头状态
   * @param {object} o
   * @param {number} o.x @param {number} o.y @param {number} o.r
   * @param {number} [o.n=8]        旋转对称数
   * @param {number} [o.unfold=1]   展开进度
   * @param {number} [o.rotate=0]   整体旋转（弧度）
   * @param {number} [o.lift=1] @param {number} [o.alpha=1] @param {number} [o.seed=1]
   */
  J.rosette = function (ctx, s, o) {
    const n = o.n ?? 8, R = o.r, x = o.x, y = o.y;
    const unfold = wk.clamp(o.unfold ?? 1);
    const wedge = Math.PI / n; // 半瓣
    const sweep = wk.lerp(wedge * 2, Math.PI * 2, wk.ease.sineInOut(unfold));
    const rot = (o.rotate ?? 0) - sweep / 2 - Math.PI / 2;
    const r = wk.rng(o.seed ?? 1);
    const motif = {
      petal: [r.range(0.52, 0.6), r.range(0.22, 0.28)],
      cres: r.range(0.36, 0.42),
      dot: r.range(0.72, 0.78),
    };
    J.sheet(ctx, s, (g) => {
      g.beginPath();
      g.moveTo(x, y);
      g.arc(x, y, R, rot, rot + sweep);
      g.closePath();
      g.fill();
    }, (g) => {
      // 每个半瓣：同一组洞，镜像 + 旋转
      const copies = Math.ceil(sweep / wedge - 1e-6);
      for (let k = 0; k < copies; k++) {
        const a0 = rot + k * wedge;
        const mirror = k % 2 === 1;
        g.save();
        g.translate(x, y);
        g.rotate(a0 + (mirror ? wedge : 0));
        if (mirror) g.scale(1, -1);
        // 局部坐标：x 轴沿半瓣的一条边，半瓣张角 wedge
        const at = (rr, frac) => [Math.cos(wedge * frac) * rr * R, Math.sin(wedge * frac) * rr * R];
        // 外圈锯齿
        const arc = [];
        for (let i = 0; i <= 8; i++) arc.push(at(0.88, i / 8));
        J.sawtooth(g, arc, { depth: 0.07 * R, step: 0.045 * R, side: -1 });
        // 花瓣洞
        J.drop(g, ...at(motif.petal[0], 0.55), motif.petal[1] * R, 0.06 * R, wedge * 0.55);
        // 月牙
        J.crescent(g, ...at(motif.cres, 0.5), 0.07 * R, wedge * 0.5 + Math.PI, 0.4);
        // 小圆洞
        g.beginPath();
        g.arc(...at(motif.dot, 0.25), 0.022 * R, 0, Math.PI * 2);
        g.fill();
        // 中心环上的锯齿
        const inner = [];
        for (let i = 0; i <= 6; i++) inner.push(at(0.2, i / 6));
        J.sawtooth(g, inner, { depth: 0.06 * R, step: 0.04 * R, side: 1 });
        g.restore();
      }
      // 花心圆洞
      g.beginPath();
      g.arc(x, y, 0.07 * R, 0, Math.PI * 2);
      g.fill();
    }, { lift: o.lift ?? 1, alpha: o.alpha });
  };

  // ───────────── 鱼 · 技法「鱼」「剪开」 ─────────────

  /** 鱼形外轮廓（局部坐标，鱼头朝左，长约 2L）。纯函数。 */
  function fishOutline(L) {
    return [
      [-L, 0], [-0.8 * L, -0.42 * L], [-0.3 * L, -0.6 * L], [0.3 * L, -0.45 * L], [0.7 * L, -0.15 * L],
      [1.15 * L, -0.55 * L], [1.05 * L, 0], [1.15 * L, 0.55 * L],
      [0.7 * L, 0.15 * L], [0.3 * L, 0.45 * L], [-0.3 * L, 0.6 * L], [-0.8 * L, 0.42 * L],
    ];
  }

  function fishPath(g, x, y, L, angle, flip) {
    const pts = C.smoothPath([...fishOutline(L), fishOutline(L)[0], fishOutline(L)[1]], 3).pts;
    const ca = Math.cos(angle), sa = Math.sin(angle), f = flip ? -1 : 1;
    g.beginPath();
    pts.forEach(([px, py], i) => {
      const qx = px * f, X = x + qx * ca - py * sa, Y = y + qx * sa + py * ca;
      i ? g.lineTo(X, Y) : g.moveTo(X, Y);
    });
    g.closePath();
  }

  /**
   * 一条剪纸鱼：月牙鳞、圆眼、鳃边锯齿、尾上细条。
   * cut 0→1：剪刀沿外轮廓剪开（白色剪痕前进）；scales 0→1：鳞片依次剪出。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {object} o
   * @param {number} o.x @param {number} o.y @param {number} o.size  中心与体长的一半（像素）
   * @param {number} [o.angle=0] @param {boolean} [o.flip=false] 朝右
   * @param {number} [o.cut=1] @param {number} [o.scales=1] @param {number} [o.lift=1] @param {number} [o.alpha=1]
   */
  J.fish = function (ctx, s, o) {
    const L = o.size, x = o.x, y = o.y, ang = o.angle ?? 0, f = o.flip ? -1 : 1;
    const cut = o.cut ?? 1, sc = o.scales ?? 1;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const T = (px, py) => [x + px * f * ca - py * sa, y + px * f * sa + py * ca];
    const u = s.u;
    if (cut < 1) {
      // 还没剪完：一张方纸，剪痕沿轮廓前进
      const outline = C.smoothPath([...fishOutline(L), fishOutline(L)[0]], 2);
      const end = outline.total * cut;
      J.sheet(ctx, s, (g) => {
        g.beginPath();
        const c = [T(-1.35 * L, -0.85 * L), T(1.35 * L, -0.85 * L), T(1.35 * L, 0.85 * L), T(-1.35 * L, 0.85 * L)];
        c.forEach(([X, Y], i) => (i ? g.lineTo(X, Y) : g.moveTo(X, Y)));
        g.closePath();
        g.fill();
      }, (g) => {
        g.lineWidth = 4 * u;
        g.lineCap = 'round';
        g.beginPath();
        let k = 0;
        for (let i = 0; i < outline.pts.length && outline.len[i] <= end; i++, k++) {
          const [X, Y] = T(...outline.pts[i]);
          k ? g.lineTo(X, Y) : g.moveTo(X, Y);
        }
        g.stroke();
      }, { lift: 0.3, alpha: o.alpha });
      return;
    }
    J.sheet(ctx, s, (g) => {
      fishPath(g, x, y, L, ang, o.flip);
      g.fill();
    }, (g) => {
      // 眼
      g.beginPath();
      g.arc(...T(-0.68 * L, -0.12 * L), 0.09 * L, 0, Math.PI * 2);
      g.fill();
      // 鳃边锯齿
      const gill = [T(-0.45 * L, -0.45 * L), T(-0.38 * L, 0), T(-0.45 * L, 0.45 * L)];
      J.sawtooth(g, gill, { depth: 0.12 * L, step: 0.07 * L, side: o.flip ? -1 : 1 });
      // 鳞：月牙按行列依次出现
      const rows = [-0.28, -0.05, 0.18], cols = [-0.2, 0.05, 0.3, 0.52];
      const n = rows.length * cols.length;
      let i = 0;
      for (const ry of rows) for (const cx of cols) {
        const k = wk.stagger(sc, i++, n, 0, 1, 0.5);
        if (k <= 0) continue;
        const rr = 0.11 * L * (1 - Math.abs(ry) * 0.6) * wk.ease.cubicOut(k);
        J.crescent(g, ...T(cx * L + (Math.abs(ry) > 0.2 ? 0.1 * L : 0), ry * L), rr, ang + (o.flip ? 0 : Math.PI), 0.42);
      }
      // 尾上细条
      const kt = wk.seg(sc, 0.6, 1);
      if (kt > 0) {
        g.lineWidth = 0.035 * L;
        g.lineCap = 'round';
        for (const d of [-0.32, -0.14, 0.14, 0.32]) {
          g.beginPath();
          g.moveTo(...T(0.82 * L, d * 0.4 * L));
          g.lineTo(...T(wk.lerp(0.82, 1.04, kt) * L, d * L));
          g.stroke();
        }
      }
    }, { lift: o.lift ?? 1, alpha: o.alpha });
  };

  // ───────────── 斗方字 · 技法「斗方」 ─────────────

  /**
   * 斗方：一张倒置方纸（菱形），中间剪出一个字（阳刻：字留下，周围剪空成一圈边）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {object} o
   * @param {number} o.x @param {number} o.y @param {number} o.size  中心与边长
   * @param {string} o.text 单字
   * @param {string} [o.family='Ma Shan Zheng']
   * @param {number} [o.reveal=1] 字从下往上剪出的进度
   * @param {number} [o.rotate=0] @param {number} [o.lift=1]
   */
  J.doufang = function (ctx, s, o) {
    const S = o.size, h = S / Math.SQRT2;
    const rot = o.rotate ?? 0;
    J.sheet(ctx, s, (g) => {
      g.save();
      g.translate(o.x, o.y);
      g.rotate(rot + Math.PI / 4);
      g.fillRect(-h, -h, 2 * h, 2 * h);
      g.restore();
    }, (g) => {
      g.save();
      g.translate(o.x, o.y);
      g.rotate(rot);
      // 内圈锯齿边框
      g.save();
      g.rotate(Math.PI / 4);
      const b = h * 0.86;
      for (const pts of [[[-b, -b], [b, -b]], [[b, -b], [b, b]], [[b, b], [-b, b]], [[-b, b], [-b, -b]]]) J.sawtooth(g, pts, { depth: 0.06 * S, step: 0.05 * S, side: 1 });
      g.restore();
      // 字：剪空字周围的一块圆，再把字留下 → 先挖圆，再用字形"补"回来
      const k = wk.clamp(o.reveal ?? 1);
      if (k > 0) {
        const R = S * 0.36;
        g.save();
        g.beginPath();
        g.rect(-R, R - 2 * R * k, 2 * R, 2 * R * k);
        g.clip();
        g.beginPath();
        g.arc(0, 0, R, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      g.restore();
    }, { lift: o.lift ?? 1 });
    // 字（红纸剪下的阳文字）补回到挖空处
    const k = wk.clamp(o.reveal ?? 1);
    if (k > 0) {
      ctx.save();
      ctx.translate(o.x, o.y);
      ctx.rotate(rot);
      const R = S * 0.36;
      ctx.beginPath();
      ctx.rect(-R, R - 2 * R * k, 2 * R, 2 * R * k);
      ctx.clip();
      ctx.fillStyle = P.red;
      ctx.font = wk.font(o.family || 'Ma Shan Zheng', Math.round(S * 0.52));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = P.shadow;
      ctx.shadowBlur = 6 * s.u;
      ctx.shadowOffsetX = 3 * s.u;
      ctx.shadowOffsetY = 4 * s.u;
      ctx.fillText(o.text, 0, S * 0.02);
      ctx.restore();
    }
  };

  // ───────────── 剪纸字 · 技法「剪纸字」 ─────────────

  /**
   * 一排红纸剪出的字（逐字贴上：从轻微放大、偏转落到原位）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {string} text
   * @param {{x:number, y:number, size:number, gap?:number, progress?:number, family?:string}} o  x 是整行中心
   */
  J.title = function (ctx, s, text, o) {
    const chars = [...text];
    const gap = (o.gap ?? 1.15) * o.size;
    const x0 = o.x - ((chars.length - 1) * gap) / 2;
    chars.forEach((ch, i) => {
      const k = wk.stagger(o.progress ?? 1, i, chars.length, 0, 1, 0.5);
      if (k <= 0) return;
      const e = wk.ease.cubicOut(k);
      ctx.save();
      ctx.translate(x0 + i * gap, o.y);
      ctx.rotate((1 - e) * (i % 2 ? 0.12 : -0.12));
      ctx.scale(1 + 0.12 * (1 - e), 1 + 0.12 * (1 - e));
      ctx.globalAlpha = Math.min(1, k * 2);
      ctx.fillStyle = P.red;
      ctx.font = wk.font(o.family || 'Ma Shan Zheng', Math.round(o.size));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = P.shadow;
      ctx.shadowBlur = (4 + 8 * (1 - e)) * s.u;
      ctx.shadowOffsetX = (2 + 6 * (1 - e)) * s.u;
      ctx.shadowOffsetY = (3 + 8 * (1 - e)) * s.u;
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    });
  };

  /**
   * 以画内点为中心放大取景（换景别、缓推）。用法同 wk.gongbi.view：save → view → 画 → restore。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {{cx:number, cy:number, zoom:number}} v
   */
  J.view = function (ctx, s, v) {
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
  };

  /** 洒金：窗纸上几点金色小圆（与 t 无关的固定位置）。 */
  J.goldFlecks = function (ctx, s, { n = 40, alpha = 0.7, seed = 9 } = {}) {
    const r = wk.rng(seed);
    ctx.save();
    ctx.fillStyle = P.gold;
    for (let i = 0; i < n; i++) {
      ctx.globalAlpha = alpha * r.range(0.3, 1);
      ctx.beginPath();
      ctx.arc(r() * s.W, r() * s.H, r.range(1, 3.2) * s.u, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
})();
