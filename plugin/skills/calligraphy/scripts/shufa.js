/* 书法笔势 · 风格积木 —— 挂在 wk.shufa 下。依赖 wk.c2d、wk.post（film-post）。
 * 毛笔书写的过程本身就是画面：宣纸或洒金笺上，按真实笔顺一笔笔写出大字——起笔藏锋、行笔提按、
 * 收笔回锋，转折处顿笔，笔画末端飞白；笔与笔之间有停顿，连笔处有细游丝；墨色先浓后枯。
 * 字的骨架是手工定义的控制点（不依赖字体轮廓），笔触由 wk.c2d.brush 的 progress / pressure / dry 控制。
 * 长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const S = (wk.shufa = {});

  /** 色板（STYLE.md「2. 色彩」） */
  S.palette = { paper: '#F2EBDD', jian: '#EFE2C4', gold: '#C8A451', ink: '#151311', red: '#B22C22' };
  const P = S.palette;

  // —— 笔画类型：提按（沿笔画 u∈[0,1] 的压力倍数）、两端收细比例、起收笔方式 ——
  const sm = wk.smoothstep;
  const TYPES = {
    dot: { press: (u) => 0.5 + 0.8 * Math.sin(Math.PI * Math.min(1, u * 0.8)), taper: [0.3, 0.35], head: 'none', tail: 'back' },
    heng: { press: (u) => 1.15 - 0.3 * Math.sin(Math.PI * u) + 0.25 * sm(0.82, 1, u), taper: [0.06, 0.12], head: 'hide', tail: 'back' },
    corner: { press: (u) => 1.1 - 0.25 * Math.sin(Math.PI * u) + 0.35 * sm(0.85, 1, u), taper: [0.06, 0.04], head: 'hide', tail: 'none' },
    shu: { press: (u) => 1.25 * (1 - sm(0, 0.12, u)) + 0.95 * sm(0, 0.12, u) - 0.12 * Math.sin(Math.PI * u) + 0.2 * sm(0.85, 1, u), taper: [0.03, 0.1], head: 'none', tail: 'back' },
    gou: { press: (u) => 1.25 - 0.9 * u, taper: [0.02, 0.75], head: 'none', tail: 'out' },
    ti: { press: (u) => 1.15 - 0.55 * u, taper: [0.08, 0.55], head: 'hide', tail: 'out' },
    pie: { press: (u) => 1.2 - 0.8 * u, taper: [0.06, 0.55], head: 'hide', tail: 'out' },
    na: { press: (u) => 0.42 + 0.95 * sm(0, 0.78, u) - 0.45 * sm(0.86, 1, u), taper: [0.18, 0.22], head: 'hide', tail: 'out' },
    wogou: { press: (u) => 0.55 + 0.6 * sm(0, 0.6, u) - 0.5 * sm(0.8, 1, u), taper: [0.15, 0.5], head: 'hide', tail: 'out' },
  };
  S.types = TYPES;

  /**
   * 字库（字框 0..1，y 向下）：每笔 { name, type, pts, w?, link? }；link 为 true 时这一笔收笔后有游丝连到下一笔起笔（只给相距很近、笔势相连的两笔）。
   * 「永」按永字八法分成八笔：侧（点）、勒（横）、努（竖）、趯（钩）、策（提）、掠（长撇）、啄（短撇）、磔（捺）。
   */
  S.chars = {
    永: [
      { name: '侧', type: 'dot', pts: [[0.455, 0.045], [0.485, 0.08], [0.52, 0.125], [0.535, 0.16]], w: 0.85, link: true },
      { name: '勒', type: 'corner', pts: [[0.31, 0.255], [0.4, 0.247], [0.5, 0.236]] },
      { name: '努', type: 'shu', pts: [[0.505, 0.236], [0.517, 0.45], [0.512, 0.68], [0.505, 0.86]] },
      { name: '趯', type: 'gou', pts: [[0.505, 0.86], [0.475, 0.838], [0.425, 0.8]] },
      { name: '策', type: 'ti', pts: [[0.15, 0.475], [0.25, 0.445], [0.355, 0.41]], w: 0.9 },
      { name: '掠', type: 'pie', pts: [[0.36, 0.41], [0.335, 0.52], [0.255, 0.65], [0.11, 0.8]] },
      { name: '啄', type: 'pie', pts: [[0.765, 0.3], [0.68, 0.38], [0.585, 0.46]], w: 0.95 },
      { name: '磔', type: 'na', pts: [[0.585, 0.47], [0.66, 0.57], [0.76, 0.7], [0.86, 0.79], [0.98, 0.83]], w: 1.15 },
    ],
    山: [
      { name: '中竖', type: 'shu', pts: [[0.5, 0.1], [0.505, 0.45], [0.5, 0.8]] },
      { name: '左竖', type: 'shu', pts: [[0.18, 0.4], [0.185, 0.6], [0.19, 0.82]] },
      { name: '底横', type: 'heng', pts: [[0.19, 0.82], [0.5, 0.815], [0.82, 0.805]] },
      { name: '右竖', type: 'shu', pts: [[0.82, 0.32], [0.825, 0.6], [0.82, 0.9]] },
    ],
    心: [
      { name: '左点', type: 'dot', pts: [[0.13, 0.5], [0.18, 0.58], [0.21, 0.66]] },
      { name: '卧钩', type: 'wogou', pts: [[0.3, 0.36], [0.33, 0.68], [0.45, 0.82], [0.68, 0.8], [0.78, 0.63]] },
      { name: '中点', type: 'dot', pts: [[0.46, 0.18], [0.52, 0.27], [0.55, 0.34]], link: true },
      { name: '右点', type: 'dot', pts: [[0.73, 0.35], [0.79, 0.43], [0.83, 0.52]] },
    ],
    水: [
      { name: '竖', type: 'shu', pts: [[0.5, 0.07], [0.512, 0.5], [0.505, 0.88]] },
      { name: '钩', type: 'gou', pts: [[0.505, 0.88], [0.46, 0.845], [0.4, 0.8]] },
      { name: '横', type: 'corner', pts: [[0.13, 0.34], [0.26, 0.335], [0.38, 0.32]] },
      { name: '撇', type: 'pie', pts: [[0.385, 0.32], [0.33, 0.52], [0.13, 0.74]] },
      { name: '短撇', type: 'pie', pts: [[0.8, 0.22], [0.7, 0.33], [0.575, 0.44]], w: 0.9 },
      { name: '捺', type: 'na', pts: [[0.575, 0.45], [0.7, 0.62], [0.85, 0.75], [0.97, 0.79]] },
    ],
  };

  /** 取景：{ cx, cy, zoom } → 把画面坐标映射到屏幕。笔触直接画在屏幕坐标里，推近时也是清晰的。 */
  S.mapper = (s, v) => {
    const z = v ? v.zoom : 1, cx = v ? v.cx : s.W / 2, cy = v ? v.cy : s.H / 2;
    return { z, f: (x, y) => [(x - cx) * z + s.W / 2, (y - cy) * z + s.H / 2] };
  };
  S.blend = (a, b, k) => ({ cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) });
  /** 在取景变换里画（纸、落款、印章这类不需要放大后仍锐利的层）。 */
  S.view = function (ctx, s, v) {
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
  };

  /**
   * 纸（缓存）：宣纸（gold 0）或洒金笺（gold > 0，暖色底上撒细碎金箔）。在取景变换里画。
   * @param {{gold?:number, seed?:number}} [o]
   */
  S.paper = function (ctx, s, o = {}) {
    const gold = o.gold ?? 0, seed = o.seed ?? 11;
    // 纸比画面四周各宽出 25%，推拉、竖版时不露边
    const mx = Math.round(s.W * 0.25), my = Math.round(s.H * 0.25), PW = s.W + 2 * mx, PH = s.H + 2 * my;
    const base = C.paper(PW, PH, { color: gold > 0 ? P.jian : P.paper, seed, fibers: 800, grain: 0.045, mottle: 0.028 });
    if (gold <= 0) { ctx.drawImage(base, -mx, -my); return; }
    const img = C.cached(`shufa-jian:${PW}x${PH}:${gold}:${seed}`, PW, PH, (g, w, h) => {
      g.drawImage(base, 0, 0);
      const r = wk.rng(seed + 3), n = Math.round(260 * gold * (w * h) / (1920 * 1080));
      for (let i = 0; i < n; i++) {
        const x = r() * w, y = r() * h, sz = r.range(2, 9) * s.u * (r() < 0.1 ? 2.2 : 1), k = r.int(3, 6), a0 = r() * 6;
        g.fillStyle = C.rgba(P.gold, r.range(0.35, 0.8));
        g.beginPath();
        for (let j = 0; j < k; j++) { const a = a0 + (j / k) * Math.PI * 2, rr = sz * r.range(0.4, 1); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.8); }
        g.fill();
      }
    });
    ctx.drawImage(img, -mx, -my);
  };

  // 起笔藏锋、收笔回锋：在控制点两端各补一个很短的反向点
  function shape(st, x, y, size) {
    const T = TYPES[st.type] || TYPES.heng;
    const pts = st.pts.map(([px, py]) => [x + (px - 0.5) * size, y + (py - 0.5) * size]);
    const d = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
    const rot = ([dx, dy], a) => [dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)];
    if (T.head === 'hide') { const v = rot(d(pts[0], pts[1]), 2.4); pts.unshift([pts[0][0] + v[0] * size * 0.022, pts[0][1] + v[1] * size * 0.022]); }
    if (T.tail === 'back') { const n = pts.length, v = rot(d(pts[n - 2], pts[n - 1]), 2.6); pts.push([pts[n - 1][0] + v[0] * size * 0.014, pts[n - 1][1] + v[1] * size * 0.014]); }
    return { pts, T };
  }

  /**
   * 写一笔。progress 0→1 为这一笔写到哪里；dry 0..1 飞白程度；alpha 墨色浓淡。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{type:string, pts:number[][], w?:number}} st 一笔（字框坐标）
   * @param {{x:number, y:number, size:number, progress?:number, dry?:number, alpha?:number, wet?:number, weight?:number, view?:object, seed?:number}} o x,y 字框中心，size 字框边长（画面坐标）；wet 0..1 再压一遍的浓度（新蘸墨）
   */
  S.stroke = function (ctx, s, st, o) {
    const k = wk.clamp(o.progress ?? 1);
    if (k <= 0) return;
    const { pts, T } = shape(st, o.x, o.y, o.size);
    const M = S.mapper(s, o.view), sp = pts.map(([x, y]) => M.f(x, y));
    const w = o.size * (o.weight ?? 0.085) * (st.w ?? 1) * M.z;
    const bo = { width: w, color: P.ink, alpha: o.alpha ?? 0.94, progress: k, taper: T.taper, pressure: T.press, dry: o.dry ?? 0.2, bristles: 16, jitter: 0.05, bleed: (o.dry ?? 0.2) > 0.25 ? 0 : w * 0.1, seed: o.seed ?? 1 };
    C.brush(ctx, sp, bo);
    // 新蘸的墨更浓：同一笔（同一笔毛分布）再压一遍
    if ((o.wet ?? 0) > 0) C.brush(ctx, sp, { ...bo, alpha: bo.alpha * o.wet, bleed: 0 });
  };

  /**
   * 游丝：上一笔收笔到下一笔起笔之间一根极细的墨线（笔将离未离时带出），k 为画出的进度。
   * @param {{a:number[], b:number[], k:number, size:number, view?:object, alpha?:number}} o a、b 为字框坐标
   */
  S.thread = function (ctx, s, o) {
    const k = wk.clamp(o.k);
    if (k <= 0) return;
    const M = S.mapper(s, o.view), X = (p) => M.f(o.x + (p[0] - 0.5) * o.size, o.y + (p[1] - 0.5) * o.size);
    const a = o.a, b = o.b, mid = [(a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.12, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.12];
    C.brush(ctx, [X(a), X(mid), X(b)], { width: o.size * 0.006 * M.z, color: P.ink, alpha: o.alpha ?? 0.45, progress: k, taper: [0.3, 0.3], dry: 0.35, bristles: 3, bleed: 0, jitter: 0.2, seed: 9 });
  };

  /**
   * 笔顺时间表：按每笔长度分配书写时长，笔间停顿 pause（笔离纸）；转折（corner → 下一笔）只停 corner 秒（顿笔）。
   * @returns {{t0:number, t1:number}[]}
   */
  S.timeline = function (strokes, { start = 0, speed = 0.9, pause = 0.25, corner = 0.12, min = 0.22 } = {}) {
    let t = start;
    return strokes.map((st, i) => {
      let L = 0;
      for (let j = 1; j < st.pts.length; j++) L += Math.hypot(st.pts[j][0] - st.pts[j - 1][0], st.pts[j][1] - st.pts[j - 1][1]);
      const t0 = t, t1 = t0 + Math.max(min, L / speed);
      const next = strokes[i + 1];
      t = t1 + (st.type === 'corner' ? corner : next && next.type === 'gou' ? 0.02 : pause);
      return { t0, t1 };
    });
  };

  /**
   * 写一个字：ks[i] 为第 i 笔的进度；墨色先浓后枯（dip 为重新蘸墨的笔序号），连笔处画游丝。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {string|object[]} ch 字库里的字或笔画数组
   * @param {{x:number, y:number, size:number, ks:number[], links?:object, view?:object, dip?:number[], dryEnd?:number, wetEnd?:number, weight?:number, seed?:number}} o
 *   dryEnd / wetEnd：最后一笔额外的飞白与压墨（收尾一笔常重按、末端飞白）；links[i] 为第 i 笔之后游丝的进度
   */
  S.glyph = function (ctx, s, ch, o) {
    const strokes = typeof ch === 'string' ? S.chars[ch] : ch;
    const dips = o.dip || [0];
    strokes.forEach((st, i) => {
      const since = i - Math.max(...dips.filter((d) => d <= i));
      const dry = Math.min(0.6, 0.06 + since * 0.05 + (i === strokes.length - 1 ? o.dryEnd ?? 0.2 : 0));
      const last = i === strokes.length - 1, alpha = 0.96 - since * 0.03, wet = last ? o.wetEnd ?? 0.7 : Math.max(0, 0.6 - since * 0.2);
      S.stroke(ctx, s, st, { x: o.x, y: o.y, size: o.size, progress: o.ks[i] ?? 0, dry, alpha, wet, view: o.view, weight: o.weight, seed: (o.seed ?? 1) * 31 + i });
      if (st.link && strokes[i + 1] && (o.ks[i] ?? 0) >= 1) {
        const gap = wk.clamp((o.ks[i + 1] ?? 0) > 0 ? 1 : o.links?.[i] ?? 0);
        S.thread(ctx, s, { x: o.x, y: o.y, size: o.size, a: st.pts[st.pts.length - 1], b: strokes[i + 1].pts[0], k: gap, view: o.view });
      }
    });
  };

  /**
   * 落款：竖排小字（多列从右往左），逐字写出。在取景变换里画。
   * @param {{x:number, y:number, size:number, text:string|string[], progress?:number}} o
   */
  S.inscribe = function (ctx, o) {
    C.verticalText(ctx, o.text, { family: 'Zhi Mang Xing', color: P.ink, alpha: 0.9, gap: 0.04, colGap: 0.35, ...o });
  };
  /** 朱文/白文印（同 wk.c2d.seal，默认印泥红）。 */
  S.seal = (ctx, o) => C.seal(ctx, { color: P.red, family: 'Ma Shan Zheng', ...o });

  // 化：两幅画面叠化用的整幅缓冲（每帧整幅重画，不跨帧累积）
  let dbuf = null;
  /**
   * 化（叠化转场）：先画 drawA，再把 drawB 画在缓冲上、以 k 的不透明度叠上来。两个画面都按各自的取景完整画出。
   * 大幅推拉（如从特写回到全景）改用它，帧差远小于快速推拉。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {number} k 0..1
   * @param {(c:CanvasRenderingContext2D)=>void} drawA
   * @param {(c:CanvasRenderingContext2D)=>void} drawB
   */
  S.dissolve = function (ctx, s, k, drawA, drawB) {
    const e = wk.clamp(k);
    if (e >= 1) return drawB(ctx);
    drawA(ctx);
    if (e <= 0) return;
    if (!dbuf || dbuf.canvas.width !== s.W || dbuf.canvas.height !== s.H) dbuf = C.offscreen(s.W, s.H);
    const g = dbuf.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.filter = 'none';
    g.fillStyle = P.paper;
    g.fillRect(0, 0, s.W, s.H);
    drawB(g);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = e;
    ctx.drawImage(dbuf.canvas, 0, 0);
    ctx.restore();
  };

  /** 书法后期：极轻颗粒与四角压暗。 */
  S.finish = function (ctx, s) {
    wk.post.grain(ctx, s, { amount: 0.045, size: 1.3 });
    wk.post.vignette(ctx, s, { amount: 0.28, inner: 0.5 });
  };
})();
