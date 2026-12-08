/* 书法笔势 · 风格积木 —— 挂在 wk.shufa 下。依赖 wk.c2d、wk.post（film-post）。
 * 毛笔书写的过程本身就是画面：宣纸或洒金笺上，按真实笔顺一笔笔写出大字——起笔藏锋、行笔提按、
 * 收笔回锋，转折处顿笔，笔画末端飞白；笔与笔之间有停顿，连笔处有细游丝；墨色先浓后枯。
 * 字的骨架是手工定义的控制点 [x, y, r]（不依赖字体轮廓）；笔触是积木自带的盖印式毛笔：沿骨架连续盖斜放的笔锋椭圆，
 * 半径随控制点变化（提按），跑干的笔毛挖出飞白丝缕。
 * 长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const S = (wk.shufa = {});

  /** 色板（STYLE.md「2. 色彩」） */
  S.palette = { paper: '#F2EBDD', jian: '#EFE2C4', gold: '#C8A451', ink: '#151311', red: '#B22C22' };
  const P = S.palette;

  /**
   * 笔锋：毛笔按在纸上的印子近似一个斜放的椭圆（长轴朝右下约 40°，短长比 0.74）。
   * 每笔沿骨架连续盖这个椭圆，椭圆大小随控制点上的半径变化——所以横的起笔天然是「\」形斜切的圆头，
   * 竖的起笔左高右肩，捺顺着长轴走就细、撇横着长轴走就粗。
   */
  S.nib = { angle: 0.7, ratio: 0.74 };

  /**
   * 笔画类型（只决定笔顺停顿与默认飞白起点；粗细全部写在控制点的第三个数里）。
   * dryFrom：从笔画的哪个位置起笔毛开始跑干（0..1）；dry：这类笔画额外的干枯量（行笔快、出锋的笔更容易飞白）；
   * texture：顺锋细纹的浓度（点太短，细纹会绕成一圈圈，关掉）。一笔里也可以单独给 dryFrom、ratio（笔锋椭圆短长比）覆盖。
   */
  S.types = {
    dot: { dryFrom: 0.7, dry: -0.1, texture: 0 },
    heng: { dryFrom: 0.4, dry: 0 },
    corner: { dryFrom: 0.5, dry: 0 },
    shu: { dryFrom: 0.5, dry: -0.06 },
    gou: { dryFrom: 0.5, dry: 0.02, texture: 0 },
    ti: { dryFrom: 0.35, dry: 0.1 },
    pie: { dryFrom: 0.35, dry: 0.12 },
    na: { dryFrom: 0.45, dry: 0 },
    wogou: { dryFrom: 0.4, dry: 0.05 },
  };

  /**
   * 字库（字框 0..1，y 向下）：每笔 { name, type, pts, link? }，pts 为 [x, y, r]，r 是该处笔锋椭圆的半长轴（字框单位，
   * 主笔约 0.04；出锋的笔尖给 0.002 左右，藏锋的入笔点给一个偏到笔画外侧的小半径点）。
   * link 为 true 时这一笔收笔后有游丝连到下一笔起笔。
   * 「永」按永字八法分成八笔：侧（点）、勒（横）、努（竖）、趯（钩）、策（提）、掠（长撇）、啄（短撇）、磔（捺）。
   * 结构：中竖略偏左（x≈0.485）；点在竖头正上方；左边「策 + 掠」与右边「啄 + 磔」左右舒展，捺比撇略长、捺脚压得最低。
   */
  S.chars = {
    永: [
      // 侧：尖入、向右下渐按、收笔圆而略回锋；长约 0.12、宽约 0.075
      { name: '侧', type: 'dot', pts: [[0.461, 0.063, 0.003], [0.475, 0.076, 0.014], [0.492, 0.096, 0.027], [0.503, 0.114, 0.034], [0.505, 0.125, 0.034], [0.5, 0.131, 0.03]], link: true },
      // 勒：入笔点偏左上、向右下一按成斜切圆头，中段略细并微微上扬，到转折处轻顿
      { name: '勒', type: 'corner', pts: [[0.3, 0.262, 0.014], [0.315, 0.28, 0.038], [0.345, 0.276, 0.033], [0.41, 0.267, 0.029], [0.47, 0.259, 0.032], [0.5, 0.257, 0.036]] },
      // 努：转折处右肩先顿再折下，竖身挺直、中段略收，到底再按住
      { name: '努', type: 'shu', pts: [[0.508, 0.252, 0.04], [0.496, 0.285, 0.046], [0.488, 0.4, 0.042], [0.485, 0.6, 0.041], [0.485, 0.78, 0.043], [0.488, 0.835, 0.045]] },
      // 趯：竖底顿住后向左上踢出，短而尖
      { name: '趯', type: 'gou', pts: [[0.49, 0.835, 0.044], [0.484, 0.864, 0.044], [0.456, 0.858, 0.039], [0.428, 0.836, 0.026], [0.404, 0.815, 0.011], [0.384, 0.799, 0.002]] },
      // 策：藏锋起笔、向右上斜挑，越写越提，末端接掠
      { name: '策', type: 'ti', pts: [[0.13, 0.468, 0.013], [0.148, 0.487, 0.036], [0.18, 0.478, 0.031], [0.26, 0.453, 0.026], [0.33, 0.43, 0.024], [0.36, 0.42, 0.026]] },
      // 掠：转折处右上角先顿，再由重到轻向左下长撇，笔尖出锋
      { name: '掠', type: 'pie', pts: [[0.352, 0.41, 0.026], [0.375, 0.432, 0.04], [0.364, 0.51, 0.036], [0.322, 0.61, 0.028], [0.245, 0.71, 0.018], [0.14, 0.79, 0.007], [0.075, 0.825, 0.002]] },
      // 啄：短撇，起笔重按、快速向左下啄出
      { name: '啄', type: 'pie', pts: [[0.76, 0.292, 0.016], [0.775, 0.31, 0.042], [0.745, 0.342, 0.036], [0.68, 0.398, 0.024], [0.6, 0.452, 0.009], [0.57, 0.468, 0.002]] },
      // 磔：轻入、一路渐按，到捺脚最重，转平出锋（捺脚底边平、笔尖贴着底边）
      { name: '磔', type: 'na', dryFrom: 0.6, pts: [[0.566, 0.47, 0.006], [0.6, 0.505, 0.015], [0.665, 0.575, 0.027], [0.735, 0.652, 0.04], [0.8, 0.722, 0.053], [0.846, 0.77, 0.06], [0.895, 0.795, 0.042], [0.945, 0.817, 0.016], [0.975, 0.826, 0.002]] },
    ],
    山: [
      { name: '中竖', type: 'shu', pts: [[0.5, 0.09, 0.03], [0.505, 0.12, 0.044], [0.502, 0.45, 0.04], [0.5, 0.78, 0.042], [0.5, 0.8, 0.04]] },
      { name: '左竖', type: 'shu', pts: [[0.18, 0.39, 0.026], [0.19, 0.42, 0.04], [0.188, 0.6, 0.036], [0.19, 0.8, 0.04]] },
      { name: '底横', type: 'heng', pts: [[0.19, 0.82, 0.03], [0.4, 0.815, 0.028], [0.7, 0.808, 0.029], [0.81, 0.805, 0.034]] },
      { name: '右竖', type: 'shu', pts: [[0.81, 0.3, 0.026], [0.825, 0.33, 0.042], [0.822, 0.6, 0.038], [0.82, 0.88, 0.042], [0.818, 0.9, 0.036]] },
    ],
    心: [
      { name: '左点', type: 'dot', pts: [[0.13, 0.5, 0.004], [0.16, 0.55, 0.022], [0.19, 0.61, 0.036], [0.2, 0.635, 0.035]] },
      { name: '卧钩', type: 'wogou', pts: [[0.3, 0.36, 0.01], [0.32, 0.52, 0.026], [0.36, 0.72, 0.038], [0.47, 0.82, 0.04], [0.66, 0.8, 0.03], [0.76, 0.66, 0.008], [0.78, 0.62, 0.002]] },
      { name: '中点', type: 'dot', pts: [[0.46, 0.2, 0.004], [0.49, 0.24, 0.022], [0.52, 0.3, 0.036], [0.53, 0.325, 0.035]], link: true },
      { name: '右点', type: 'dot', pts: [[0.73, 0.36, 0.004], [0.76, 0.41, 0.022], [0.79, 0.47, 0.036], [0.8, 0.495, 0.035]] },
    ],
    水: [
      { name: '竖', type: 'shu', pts: [[0.5, 0.07, 0.03], [0.508, 0.1, 0.044], [0.505, 0.5, 0.041], [0.503, 0.83, 0.046], [0.505, 0.87, 0.048]] },
      { name: '钩', type: 'gou', pts: [[0.505, 0.87, 0.046], [0.49, 0.875, 0.036], [0.45, 0.845, 0.016], [0.41, 0.815, 0.002]] },
      { name: '横', type: 'corner', pts: [[0.12, 0.33, 0.013], [0.138, 0.348, 0.035], [0.25, 0.338, 0.028], [0.36, 0.326, 0.03], [0.385, 0.324, 0.034]] },
      { name: '撇', type: 'pie', pts: [[0.385, 0.324, 0.034], [0.37, 0.43, 0.032], [0.3, 0.58, 0.022], [0.18, 0.7, 0.008], [0.12, 0.74, 0.002]] },
      { name: '短撇', type: 'pie', pts: [[0.79, 0.21, 0.016], [0.805, 0.23, 0.04], [0.72, 0.32, 0.026], [0.6, 0.42, 0.008], [0.575, 0.435, 0.002]] },
      { name: '捺', type: 'na', pts: [[0.575, 0.445, 0.006], [0.65, 0.54, 0.022], [0.76, 0.66, 0.042], [0.84, 0.735, 0.052], [0.9, 0.762, 0.034], [0.95, 0.782, 0.012], [0.975, 0.79, 0.002]] },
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

  // —— 笔触渲染 ——
  // 骨架：控制点 [x, y, r]（屏幕像素）按 Catmull-Rom 插值，再按弧长重采样（步长随半径，盖印处边缘不起锯齿）
  function cr(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t;
    return p1.map((_, j) => 0.5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3));
  }
  function sample(pts) {
    const d = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      const m = Math.max(4, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.5));
      for (let j = 0; j < m; j++) d.push(cr(p0, p1, p2, p3, j / m));
    }
    d.push(pts[pts.length - 1].slice());
    const X = [d[0][0]], Y = [d[0][1]], R = [Math.max(0.3, d[0][2])], L = [0];
    let acc = 0, since = 0;
    for (let i = 1; i < d.length; i++) {
      const seg = Math.hypot(d[i][0] - d[i - 1][0], d[i][1] - d[i - 1][1]);
      acc += seg; since += seg;
      const r = Math.max(0.3, d[i][2]);
      if (since >= wk.clamp(r * 0.18, 0.5, 2.5) || i === d.length - 1) { X.push(d[i][0]); Y.push(d[i][1]); R.push(r); L.push(acc); since = 0; }
    }
    return { X, Y, R, L, total: acc || 1 };
  }

  let lbuf = null; // 每笔先画在这张整幅离屏层上，再以 multiply 叠到纸上
  /**
   * 盖印式毛笔：沿骨架连续盖斜椭圆成形，再沿笔毛方向挖出飞白丝缕。
   * 飞白在同一层上用不透明的 destination-out 挖，且最外两根笔毛挖到轮廓之外，所以干透处不会剩一圈浅边。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {number[][]} pts 屏幕坐标 [x, y, r]
   * @param {{progress:number, unit:number, dry:number, dryFrom:number, alpha:number, bleed:number, texture?:number, seed:number, color?:string, ratio?:number, into?:{ctx:CanvasRenderingContext2D, box:number[]}}} o
   *   unit 为字框边长（屏幕像素），噪声按它归一化，推近时形状不变；into 给出时叠进同一个字的墨层（source-over，笔画相交处不叠黑），否则直接 multiply 到 ctx
   */
  function ink(ctx, s, pts, o) {
    const sp = sample(pts), n = sp.X.length, cut = sp.total * o.progress;
    let m = 0;
    while (m < n && sp.L[m] <= cut) m++;
    if (m < 2) return;
    const full = m === n;
    const nz = wk.noise(o.seed), A = S.nib.angle, ca = Math.cos(A), sa = Math.sin(A), q = o.ratio ?? S.nib.ratio;
    const U = (i) => sp.L[i] / o.unit;
    // 边缘的轻微起伏（纸吃墨不匀）
    const R = sp.R.map((r, i) => r * (1 + 0.03 * nz.n1(U(i) * 18 + 3) + 0.015 * nz.n1(U(i) * 70 + 9)));
    const body = new Path2D();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < m; i++) {
      const x = sp.X[i], y = sp.Y[i], r = R[i];
      if (x + r < -4 || x - r > s.W + 4 || y + r < -4 || y - r > s.H + 4) continue;
      body.moveTo(x + r * ca, y + r * sa);
      body.ellipse(x, y, r, r * q, A, 0, Math.PI * 2);
      x0 = Math.min(x0, x - r); y0 = Math.min(y0, y - r); x1 = Math.max(x1, x + r); y1 = Math.max(y1, y + r);
    }
    if (x0 === Infinity) return;
    const pad = Math.ceil(o.bleed * 3 + 3);
    x0 = Math.max(0, Math.floor(x0 - pad)); y0 = Math.max(0, Math.floor(y0 - pad));
    x1 = Math.min(s.W, Math.ceil(x1 + pad)); y1 = Math.min(s.H, Math.ceil(y1 + pad));
    if (x1 <= x0 || y1 <= y0) return;
    if (!lbuf || lbuf.canvas.width !== s.W || lbuf.canvas.height !== s.H) lbuf = C.offscreen(s.W, s.H);
    const g = lbuf.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(x0, y0, x1 - x0, y1 - y0);
    if (o.bleed > 0.4) {
      g.filter = `blur(${o.bleed.toFixed(1)}px)`;
      g.fillStyle = C.rgba(o.color ?? P.ink, 0.3);
      g.fill(body);
      g.filter = 'none';
    }
    g.fillStyle = o.color ?? P.ink;
    g.fill(body);

    // 每个采样点的法向与笔锋椭圆在法向上的半宽
    const NX = [], NY = [], HW = [];
    for (let i = 0; i < m; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      let tx = sp.X[b] - sp.X[a], ty = sp.Y[b] - sp.Y[a];
      const l = Math.hypot(tx, ty) || 1;
      tx /= l; ty /= l;
      const nx = -ty, ny = tx, pm = nx * ca + ny * sa, pp = -nx * sa + ny * ca;
      NX.push(nx); NY.push(ny); HW.push(R[i] * Math.sqrt(pm * pm + q * q * pp * pp));
    }
    // 笔毛：沿法向排开（最外两根在轮廓之外），每根含墨量不同，外侧的先干
    const br = wk.rng(o.seed + 101), NH = 22, hairs = [];
    for (let k = 0; k < NH; k++) {
      const off = -1.12 + (2.24 * (k + 0.5)) / NH + br.range(-0.03, 0.03);
      hairs.push({ off, cw: (2.24 / NH) * br.range(0.8, 1.4), ink: br.range(0.32, 1) * (Math.abs(off) > 0.72 ? 0.68 : 1), ph: br() * 100, tex: br() });
    }
    // 一根笔毛在 [i0, i1] 上的一条丝带（法向两侧各 cw/2），两端收尖；写到笔尾时顺着笔势再延出半个笔锋，盖住椭圆的尾帽
    const ribbon = (path, h, i0, i1, wmul) => {
      const tn = Math.max(3, (i1 - i0) * 0.25), Lp = [], Rp = [];
      const put = (i, x, y, tp) => {
        const wob = 0.05 * nz.n1(U(i) * 9 + h.ph), c = HW[i] * (h.off + wob), hw = (HW[i] * h.cw * wmul * tp) / 2;
        Lp.push([x + NX[i] * (c - hw), y + NY[i] * (c - hw)]);
        Rp.push([x + NX[i] * (c + hw), y + NY[i] * (c + hw)]);
      };
      const end = full && i1 === m - 1;
      for (let i = i0; i <= i1; i++) put(i, sp.X[i], sp.Y[i], Math.min(1, (i - i0 + 1) / tn, end ? 1 : (i1 - i + 1) / tn));
      if (end) {
        const tx = NY[i1], ty = -NX[i1];
        for (let j = 1; j <= 3; j++) put(i1, sp.X[i1] + tx * R[i1] * 0.45 * j, sp.Y[i1] + ty * R[i1] * 0.45 * j, 1);
      }
      if (Lp.length < 2) return;
      path.moveTo(Lp[0][0], Lp[0][1]);
      for (const p of Lp) path.lineTo(p[0], p[1]);
      for (let j = Rp.length - 1; j >= 0; j--) path.lineTo(Rp[j][0], Rp[j][1]);
      path.closePath();
    };
    g.globalCompositeOperation = 'destination-out';
    // 笔毛纹理：极淡的顺锋细纹，让墨面不死板
    const tex = o.texture ?? 0.08;
    if (tex > 0) {
      for (const h of hairs) {
        if (h.tex > 0.45 || Math.abs(h.off) > 0.9) continue;
        const p = new Path2D();
        ribbon(p, h, 0, m - 1, 0.35);
        g.fillStyle = `rgba(0,0,0,${(tex * (0.5 + h.tex)).toFixed(3)})`;
        g.fill(p);
      }
    }
    // 飞白：笔毛跑干处挖成不透明的空白丝缕
    if (o.dry > 0.02) {
      const dryPath = new Path2D();
      for (const h of hairs) {
        let i0 = -1;
        for (let i = 0; i <= m; i++) {
          const u = i < m ? sp.L[i] / sp.total : 0;
          const run = i < m ? o.dry * 2.2 * wk.smoothstep(o.dryFrom, 1, u) * (1 + 0.35 * nz.n1(u * 3 + h.ph)) + 0.12 * o.dry * nz.n1(u * 34 + h.ph * 2) : 0;
          const isDry = i < m && run > h.ink;
          if (isDry && i0 < 0) i0 = i;
          if (!isDry && i0 >= 0) { if (i - 1 - i0 >= 2) ribbon(dryPath, h, i0, i - 1, 1); i0 = -1; }
        }
      }
      g.fillStyle = '#000';
      g.fill(dryPath);
    }
    g.globalCompositeOperation = 'source-over';
    const into = o.into, c = into ? into.ctx : ctx;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha *= o.alpha;
    c.globalCompositeOperation = into ? 'source-over' : 'multiply';
    c.drawImage(lbuf.canvas, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
    c.restore();
    if (into) { const b = into.box; b[0] = Math.min(b[0], x0); b[1] = Math.min(b[1], y0); b[2] = Math.max(b[2], x1); b[3] = Math.max(b[3], y1); }
  }

  const toScreen = (s, st, o) => {
    const M = S.mapper(s, o.view), k = (o.weight ?? 1) * M.z * o.size;
    return { M, pts: st.pts.map(([px, py, r]) => { const [x, y] = M.f(o.x + (px - 0.5) * o.size, o.y + (py - 0.5) * o.size); return [x, y, (r ?? 0.03) * k]; }) };
  };

  /**
   * 写一笔。progress 0→1 为这一笔写到哪里；dry 0..1 飞白程度；alpha 墨色浓淡。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{type:string, pts:number[][]}} st 一笔（字框坐标 [x, y, r]）
   * @param {{x:number, y:number, size:number, progress?:number, dry?:number, alpha?:number, wet?:number, weight?:number, view?:object, seed?:number, color?:string}} o x,y 字框中心，size 字框边长（画面坐标）；wet 0..1 刚蘸墨的湿度（墨边微洇）；weight 笔锋粗细倍数；color 墨色
   */
  S.stroke = function (ctx, s, st, o) {
    const k = wk.clamp(o.progress ?? 1);
    if (k <= 0) return;
    const T = S.types[st.type] || S.types.heng, { M, pts } = toScreen(s, st, o);
    const wet = o.wet ?? 0;
    ink(ctx, s, pts, { progress: k, unit: o.size * M.z, dry: (o.dry ?? 0.1) + T.dry, dryFrom: st.dryFrom ?? T.dryFrom, alpha: o.alpha ?? 0.95, color: o.color, ratio: st.ratio, texture: T.texture, into: o.into, bleed: wet > 0 && (o.dry ?? 0.1) + T.dry < 0.2 ? wet * 1.2 * s.u * M.z : 0, seed: o.seed ?? 1 });
  };

  /**
   * 游丝：上一笔收笔到下一笔起笔之间一根极细的墨线（笔将离未离时带出），k 为画出的进度。
   * @param {{a:number[], b:number[], k:number, x:number, y:number, size:number, view?:object, alpha?:number}} o a、b 为字框坐标
   */
  S.thread = function (ctx, s, o) {
    const k = wk.clamp(o.k);
    if (k <= 0) return;
    // 笔离纸时向上带出一道弧再落到下一笔（弧拱向起笔与终点连线的上方）
    const a = o.a, b = o.b, mid = [(a[0] + b[0]) / 2 - (b[1] - a[1]) * 0.22, (a[1] + b[1]) / 2 + (b[0] - a[0]) * 0.22];
    const st = { pts: [[a[0], a[1], 0.0008], [mid[0], mid[1], 0.0014], [b[0], b[1], 0.0005]] };
    const { M, pts } = toScreen(s, st, o);
    ink(ctx, s, pts, { progress: k, unit: o.size * M.z, dry: 0.18, dryFrom: 0.3, alpha: o.alpha ?? 0.34, bleed: 0, texture: 0, seed: 9, ratio: 1, into: o.into });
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
 *   dryEnd / wetEnd：最后一笔额外的飞白与墨浓（收尾一笔常重按、末端飞白）；links[i] 为第 i 笔之后游丝的进度
   */
  let gbuf = null; // 一个字的墨层：各笔以 source-over 叠进来，最后整体 multiply 到纸上
  const tone = (a, b, k) => {
    const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16), ch = (sh) => Math.round(wk.lerp((pa >> sh) & 255, (pb >> sh) & 255, k));
    return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
  };
  S.glyph = function (ctx, s, ch, o) {
    const strokes = typeof ch === 'string' ? S.chars[ch] : ch;
    const dips = o.dip || [0];
    if (!gbuf || gbuf.canvas.width !== s.W || gbuf.canvas.height !== s.H) gbuf = C.offscreen(s.W, s.H);
    const into = { ctx: gbuf.ctx, box: [Infinity, Infinity, -Infinity, -Infinity] };
    gbuf.ctx.setTransform(1, 0, 0, 1, 0, 0);
    gbuf.ctx.clearRect(0, 0, s.W, s.H);
    strokes.forEach((st, i) => {
      const since = i - Math.max(...dips.filter((d) => d <= i));
      const last = i === strokes.length - 1;
      const dry = Math.min(0.6, 0.04 + since * 0.05 + (last ? o.dryEnd ?? 0.2 : 0));
      // 墨色：刚蘸墨浓黑，越往后越偏灰；末笔重按稍回浓
      const color = tone(P.ink, '#4A433A', wk.clamp(since * 0.09 - (last ? 0.08 * (o.wetEnd ?? 0.5) : 0))), wet = Math.max(0, 0.6 - since * 0.2);
      S.stroke(ctx, s, st, { x: o.x, y: o.y, size: o.size, progress: o.ks[i] ?? 0, dry, alpha: 1, color, wet, view: o.view, weight: o.weight, seed: (o.seed ?? 1) * 31 + i, into });
      if (st.link && strokes[i + 1] && (o.ks[i] ?? 0) >= 1) {
        const gap = wk.clamp((o.ks[i + 1] ?? 0) > 0 ? 1 : o.links?.[i] ?? 0);
        S.thread(ctx, s, { x: o.x, y: o.y, size: o.size, a: st.pts[st.pts.length - 1], b: strokes[i + 1].pts[0], k: gap, view: o.view, into });
      }
    });
    const [x0, y0, x1, y1] = into.box;
    if (x1 <= x0 || y1 <= y0) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha *= 0.97;
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(gbuf.canvas, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
    ctx.restore();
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
