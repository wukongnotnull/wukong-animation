/* 点彩派 · 风格积木 —— 挂在 wk.dots 下。依赖 wk.c2d（canvas2d）。
 * 点彩的画面全部由小圆点组成：每个点是一种纯色，相邻的点颜色不同，站远了在眼睛里混成一片。
 * 做法：先把场景按区域画成一张低分辨率的"区域图"（每个区域一个编号），再在画面上撒一层抖动的网格点，
 * 每个点按所在区域，从该区域的"点色表"里挑一种纯色。区域按进度一片片点出来。
 * 长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const K = (wk.dots = {});
  const TAU = Math.PI * 2;

  /** 画布底色与常用纯色（STYLE.md「2. 色彩」） */
  K.palette = {
    ground: '#F4EEDF', // 底（点与点之间露出的画布）
    blue: '#3D6FC2', sky: '#7DB4E6', violet: '#8A6CC4', rose: '#EE8FA8', white: '#FBF7EE',
    green: '#3E9B52', lime: '#9CCB4A', teal: '#2E8A86', yellow: '#F2CE3A', orange: '#EE8A2E',
    red: '#D9443A', magenta: '#C9488E', brown: '#9A5B34', navy: '#24356E',
  };
  const P = K.palette;

  /** 画布底（缓存）：暖白、极细布纹。每帧第一句。 */
  K.ground = function (ctx, s) {
    const img = C.cached(`dots-ground:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.drawImage(C.paper(w, h, { color: P.ground, seed: 4, fibers: 0, grain: 0.05, mottle: 0.02 }), 0, 0);
    });
    ctx.drawImage(img, 0, 0);
  };

  /**
   * 生成点阵（纯函数，结果缓存）：在区域图上撒抖动网格点，每点记下区域与颜色。
   * @param {object} s 镜头状态（取 W、H、u）
   * @param {object} o
   * @param {string} o.key            缓存键（场景名）
   * @param {(g:CanvasRenderingContext2D, W:number, H:number)=>void} o.paint 在区域图上画各区域：用 K.region(id) 作 fillStyle
   * @param {Record<number, string[]>} o.sets 每个区域的点色表（纯色，按出现概率重复写）
   * @param {number} [o.spacing=9]    点距（1080p 像素）
   * @param {number} [o.size=4.2]     点半径（1080p 像素）
   * @param {number} [o.seed=1]
   * @param {number} [o.map=4]        区域图的缩小倍数；区域里有细笔画（文字）时用 2
   * @returns {{dots: {x:number,y:number,r:number,c:string,region:number,order:number}[], byRegion: Map<number, any[]>}}
   */
  const memo = {};
  K.build = function (s, o) {
    const key = `${o.key}:${s.W}x${s.H}:${o.spacing ?? 9}:${o.seed ?? 1}:${o.map ?? 4}`;
    if (memo[key]) return memo[key];
    const u = s.u, sp = (o.spacing ?? 9) * u, rad = (o.size ?? 4.2) * u;
    const q = o.map ?? 4; // 区域图按 1/q 分辨率画；有细笔画（文字）时用 2
    const mw = Math.ceil(s.W / q), mh = Math.ceil(s.H / q);
    const m = C.offscreen(mw, mh);
    m.ctx.imageSmoothingEnabled = false;
    m.ctx.scale(1 / q, 1 / q);
    m.ctx.fillStyle = K.region(0);
    m.ctx.fillRect(0, 0, s.W, s.H);
    o.paint(m.ctx, s.W, s.H);
    const data = m.ctx.getImageData(0, 0, mw, mh).data;
    // 取回某格的区域编号；形状边缘抗锯齿混出来的中间值不是任何区域（红绿两个通道对不上），返回 -1
    const idAt = (mx, my) => {
      if (mx < 0 || my < 0 || mx >= mw || my >= mh) return -1;
      const i = (my * mw + mx) * 4, id = Math.round(data[i] / 16);
      return Math.abs(data[i] - id * 16) <= 1 && Math.abs(data[i + 1] - ((id * 97) % 256)) <= 1 ? id : -1;
    };
    const r = wk.rng(o.seed ?? 1);
    const dots = [];
    for (let y = sp * 0.5; y < s.H; y += sp * 0.87) {
      const row = Math.round(y / sp);
      for (let x = (row % 2) * sp * 0.5; x < s.W + sp; x += sp) {
        const px = x + r.range(-0.3, 0.3) * sp, py = y + r.range(-0.3, 0.3) * sp;
        const mx = Math.min(mw - 1, Math.max(0, Math.floor(px / q))), my = Math.min(mh - 1, Math.max(0, Math.floor(py / q)));
        // 落在边缘混色格上的点：只在周围两格内真实出现的区域里挑，选红色通道最接近的那个，
        // 免得在两个区域的交界冒出第三个区域的颜色
        let region = idAt(mx, my);
        if (region < 0) {
          const red = data[(my * mw + mx) * 4];
          let best = Infinity;
          for (let ay = -2; ay <= 2; ay++) for (let ax = -2; ax <= 2; ax++) {
            const id = idAt(mx + ax, my + ay);
            if (id >= 0 && Math.abs(red - id * 16) < best) { best = Math.abs(red - id * 16); region = id; }
          }
          if (region < 0) region = 0;
        }
        const set = o.sets[region] ?? o.sets[0];
        if (!set || !set.length) continue;
        dots.push({ x: px, y: py, r: rad * r.range(0.75, 1.15), c: set[Math.floor(r() * set.length)], region, order: r() });
      }
    }
    const byRegion = new Map();
    for (const d of dots) { if (!byRegion.has(d.region)) byRegion.set(d.region, []); byRegion.get(d.region).push(d); }
    for (const list of byRegion.values()) list.sort((a, b) => a.order - b.order);
    return (memo[key] = { dots, byRegion });
  };

  /** 区域编号（0..15）→ 区域图里的颜色：编号 ×16 存在红色通道，绿色通道存一个校验值，用来认出边缘抗锯齿混出来的中间值。 */
  K.region = (id) => `rgb(${id * 16},${(id * 97) % 256},0)`;

  /**
   * 点出一个区域：progress 0→1 按随机顺序一个个点上（每个点从小到大"点"下去）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number,y:number,r:number,c:string}[]} list 该区域的点（已按出现顺序排好）
   * @param {{progress?:number, cull?:number[]}} o cull 为可见范围 [x0, y0, x1, y1]（画内坐标），范围外不画
   */
  K.paint = function (ctx, list, o = {}) {
    const pr = o.progress ?? 1;
    if (pr <= 0 || !list) return;
    const n = list.length, shown = n * pr, soft = Math.max(1, n * 0.04);
    const [cx0, cy0, cx1, cy1] = o.cull || [-Infinity, -Infinity, Infinity, Infinity];
    let last = null;
    for (let i = 0; i < n && i < shown + soft; i++) {
      const d = list[i];
      if (d.x < cx0 || d.x > cx1 || d.y < cy0 || d.y > cy1) continue;
      const k = wk.clamp((shown - i) / soft);
      if (k <= 0) continue;
      if (d.c !== last) { ctx.fillStyle = d.c; last = d.c; }
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r * (0.4 + 0.6 * k), 0, TAU);
      ctx.fill();
    }
  };

  /** 取景变换下的可见范围（画内坐标），给 K.paint 的 cull 用。 */
  K.visible = function (s, v, pad = 10) {
    const hw = s.W / 2 / v.zoom, hh = s.H / 2 / v.zoom;
    return [v.cx - hw - pad, v.cy - hh - pad, v.cx + hw + pad, v.cy + hh + pad];
  };

  /** 以画内点为中心放大取景（主画布）。 */
  K.view = function (ctx, s, v) {
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
  };
  /** 两个取景之间插值。 */
  K.blendView = function (a, b, k) {
    return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
  };
})();
