/* 扁平尺度漫游 · 风格积木 —— 挂在 wk.scalezoom 下。不依赖工具包。
 * 扁平色块插画里的连续尺度变焦：镜头以指数速度拉远（或推近），跨越多个数量级；
 * 全片是一个以米为单位的世界，焦点在原点；每一级场景只在自己看得见的缩放区间里画，
 * 细节按「屏幕上有多少像素」逐级淡入淡出（LOD），上一级缩成下一级里的一个小点，中间没有硬切。
 * 屏幕一侧是随变焦滚动的数量级刻度、当前尺度读数；另一角是比例尺和「示意」标签。
 * 长度参数除注明「米」的以外，都是已乘 s.u 的像素。
 */
(function () {
  'use strict';
  const Z = (wk.scalezoom = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」）：各级共用一组相近的绿，天空和远山偏青，只有刻度上的指针用橙。 */
  Z.palette = {
    sky: '#DCEDE5', sun: '#F4E5B2', cloud: '#F3F7F1', ridgeFar: '#BCD8CE', ridgeNear: '#A4C9B9',
    hill: '#86B67C', hillDark: '#76A86F', rock: '#C4C9B2', river: '#A8D2D3', patch: '#4C8A55',
    crownDark: '#3F7D4D', crown: '#55965A', crownLight: '#74AE66', pine: '#3B7551', trunk: '#7A5B44', grass: '#6FA864',
    leaf: '#5EA453', leafShade: '#53984B', leafVein: '#85C168', tissue: '#5AA04F', tissueAlt: '#62A955', cell: '#6DB25D', guard: '#8CC66F',
    card: '#F7F8F3', ink: '#23343A', inkSoft: '#6B7C7F', pointer: '#E2783E',
  };
  const C = Z.palette;

  // —— 变焦曲线与取景 ——
  /**
   * 指数速度的变焦曲线：返回视野宽度的常用对数 l（log10 米）。t0 前停在 from，t1 后停在 to；
   * 中间按对数匀速走，两端各用 ramp（占总时长的比例）正弦升速、降速，没有停顿和回弹。
   * @param {number} t 全片时间
   * @param {{t0:number, t1:number, from:number, to:number, ramp?:number}} o
   */
  Z.track = function (t, o) {
    const a = wk.clamp(o.ramp ?? 0.2, 0.001, 0.5), x = wk.clamp((t - o.t0) / (o.t1 - o.t0));
    const A = (u) => u / 2 - (a / (2 * Math.PI)) * Math.sin((Math.PI * u) / a);
    const area = x < a ? A(x) : x <= 1 - a ? a / 2 + (x - a) : 1 - a - A(1 - x);
    return wk.lerp(o.from, o.to, area / (1 - a));
  };
  /** 变焦曲线上最快的速度（数量级 / 秒），排期时用来估计帧差。 */
  Z.peakSpeed = (o) => Math.abs(o.to - o.from) / (o.t1 - o.t0) / (1 - wk.clamp(o.ramp ?? 0.2, 0.001, 0.5));

  /**
   * 取景：视野宽 10^l 米，焦点（世界原点）落在画面 (fx·W, fy·H)。
   * @returns {{l:number, f:number, k:number, ox:number, oy:number, x0:number, x1:number, y0:number, y1:number}} k 每米多少像素；x0..y1 是看得见的世界范围（米）
   */
  Z.view = function (s, l, fx = 0.5, fy = 0.5) {
    const f = Math.pow(10, l), k = s.W / f, ox = fx * s.W, oy = fy * s.H;
    return { l, f, k, ox, oy, x0: -ox / k, x1: (s.W - ox) / k, y0: -oy / k, y1: (s.H - oy) / k };
  };
  /** 进入世界坐标（米，y 向下）。之后画的东西单位都是米；用完 ctx.restore()。 */
  Z.world = function (ctx, v) { ctx.save(); ctx.translate(v.ox, v.oy); ctx.scale(v.k, v.k); };
  /** 世界里的一个矩形（米）是否在画面里。 */
  Z.sees = (v, x0, y0, x1, y1) => !(x1 < v.x0 || x0 > v.x1 || y1 < v.y0 || y0 > v.y1);
  /**
   * 一级场景的可见度：l 在 [a, b] 之间淡入、[c, d] 之间淡出（log10 米）。不需要某一端时给 -Infinity / Infinity。
   * 返回 0 时这一级整个跳过不画。
   */
  Z.fade = function (l, a, b, c, d) {
    const up = a === -Infinity ? 1 : wk.smoothstep(a, b, l), dn = d === Infinity ? 1 : 1 - wk.smoothstep(c, d, l);
    return up * dn;
  };
  /** 细节按屏幕像素淡入：尺寸 m 米在屏幕上不到 p0 像素时为 0，到 p1 像素时为 1。 */
  Z.lod = (v, m, p0, p1) => wk.smoothstep(p0, p1, m * v.k);

  // —— 地形 ——
  /**
   * 地形剖面：一串 [x, y, 斜率]（米，y 向下）用三次埃尔米特曲线连起来。返回 y(x) 的纯函数。
   * @param {number[][]} pts 按 x 排好序
   */
  Z.profile = function (pts) {
    const n = pts.length;
    return (x) => {
      if (x <= pts[0][0]) return pts[0][1] + (x - pts[0][0]) * (pts[0][2] ?? 0);
      if (x >= pts[n - 1][0]) return pts[n - 1][1] + (x - pts[n - 1][0]) * (pts[n - 1][2] ?? 0);
      let i = 0;
      while (pts[i + 1][0] < x) i++;
      const [x0, y0, m0 = 0] = pts[i], [x1, y1, m1 = 0] = pts[i + 1], h = x1 - x0, u = (x - x0) / h, u2 = u * u, u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * y0 + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * y1 + (u3 - u2) * h * m1;
    };
  };
  /**
   * 把剖面以下填成一块地（在世界坐标里调用）。只在看得见的 x 范围里取样，任何缩放下坐标都不会过大。
   * @param {{color:string, top?:(x:number)=>number, x0?:number, x1?:number, n?:number}} o top 给出时只填 y(x) 与 top(x) 之间（top 在上）；x0/x1 限定横向范围
   */
  Z.land = function (ctx, v, fn, o) {
    const pad = (v.x1 - v.x0) * 0.03, a = Math.max(o.x0 ?? -Infinity, v.x0 - pad), b = Math.min(o.x1 ?? Infinity, v.x1 + pad);
    if (b <= a) return;
    const n = o.n ?? 120, xs = Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
    const ys = xs.map((x) => (o.top ? o.top(x) : fn(x)));
    if (Math.min(...ys) > v.y1 + pad) return;
    ctx.fillStyle = o.color;
    ctx.beginPath();
    xs.forEach((x, i) => (i ? ctx.lineTo(x, ys[i]) : ctx.moveTo(x, ys[i])));
    if (o.top) for (let i = n; i >= 0; i--) ctx.lineTo(xs[i], Math.min(fn(xs[i]), v.y1 + pad));
    else { ctx.lineTo(b, v.y1 + pad); ctx.lineTo(a, v.y1 + pad); }
    ctx.closePath();
    ctx.fill();
  };

  // —— 树 ——
  /**
   * 生成一棵树（只算一次，放进场景表）。阔叶树的树冠是几个圆叠成的团，针叶树是三层三角。
   * @param {() => number} rng wk.rng(seed)
   * @param {{x:number, ground:number, h:number, kind?:'broad'|'pine', tone?:number}} o 米；tone 0..2 选深浅
   */
  Z.makeTree = function (rng, o) {
    const h = o.h, kind = o.kind || 'broad', r = 0.36 * h, cx = o.x + (rng() - 0.5) * 0.08 * h, cy = o.ground - 0.62 * h;
    const lobes = [[0, 0, 1]];
    for (let i = 0, n = 4 + Math.floor(rng() * 3); i < n; i++) {
      const a = Math.PI * (0.9 + 1.2 * (i / (n - 1))) + (rng() - 0.5) * 0.3;
      lobes.push([Math.cos(a) * 0.55, Math.sin(a) * 0.45 + 0.08, 0.5 + rng() * 0.18]);
    }
    const clumps = Array.from({ length: 22 }, () => { const a = rng() * TAU, d = 0.35 + 0.5 * Math.sqrt(rng()); return [Math.cos(a) * d, Math.sin(a) * d * 0.85, 0.16 + rng() * 0.1]; });
    return { x: o.x, ground: o.ground, h, kind, r, cx, cy, lobes, clumps, tone: o.tone ?? Math.floor(rng() * 3), lean: (rng() - 0.5) * 0.06 };
  };
  const TONES = [[C.crownDark, C.crown, C.crownLight], ['#3A7449', '#4F8D55', '#6AA45F'], ['#447F50', '#5A9A5D', '#7BB36B']];
  /**
   * 画一棵树（世界坐标里）。按树在屏幕上的高度逐级加细节：几像素时只是一个圆点，再大一点出现树干、三层明暗，几百像素时出现叶团。
   * @param {object} tr Z.makeTree 的返回值
   */
  Z.tree = function (ctx, v, tr) {
    const hp = tr.h * v.k;
    if (hp < 0.6 || !Z.sees(v, tr.x - tr.h * 0.5, tr.ground - tr.h, tr.x + tr.h * 0.5, tr.ground + 0.1 * tr.h)) return;
    const [dark, mid, light] = TONES[tr.tone % 3];
    if (tr.kind === 'pine') {
      const top = tr.ground - tr.h, w = 0.3 * tr.h;
      if (hp > 8) { ctx.fillStyle = C.trunk; ctx.fillRect(tr.x - 0.025 * tr.h, tr.ground - 0.25 * tr.h, 0.05 * tr.h, 0.26 * tr.h); }
      ctx.fillStyle = hp > 6 ? C.pine : mid;
      for (let i = 0; i < 3; i++) {
        const y0 = top + i * 0.22 * tr.h, y1 = y0 + 0.4 * tr.h, hw = w * (0.55 + 0.25 * i);
        ctx.beginPath(); ctx.moveTo(tr.x, y0); ctx.lineTo(tr.x + hw, y1); ctx.lineTo(tr.x - hw, y1); ctx.closePath(); ctx.fill();
      }
      if (hp > 30) {
        // 迎光的半边：左半个三角提亮一档
        ctx.save(); ctx.globalAlpha *= Z.lod(v, tr.h, 30, 80); ctx.fillStyle = mid;
        for (let i = 0; i < 3; i++) { const y0 = top + i * 0.22 * tr.h, y1 = y0 + 0.4 * tr.h, hw = w * (0.55 + 0.25 * i); ctx.beginPath(); ctx.moveTo(tr.x, y0); ctx.lineTo(tr.x, y1); ctx.lineTo(tr.x - hw, y1); ctx.closePath(); ctx.fill(); }
        ctx.restore();
      }
      return;
    }
    const disc = (x, y, r) => { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); };
    const lobes = (col, dx, dy, sc, list = tr.lobes) => { ctx.fillStyle = col; ctx.beginPath(); for (const [lx, ly, lr] of list) disc(tr.cx + lx * tr.r + dx, tr.cy + ly * tr.r + dy, lr * tr.r * sc); ctx.fill(); };
    if (hp < 5) { ctx.fillStyle = mid; ctx.beginPath(); disc(tr.cx, tr.cy, tr.r * 1.15); ctx.fill(); return; }
    if (hp > 8) {
      const a = Z.lod(v, tr.h, 8, 18), bw = 0.075 * tr.h, tw = 0.035 * tr.h, top = tr.cy + 0.1 * tr.r;
      ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = C.trunk;
      ctx.beginPath(); ctx.moveTo(tr.x - bw / 2, tr.ground + 0.02 * tr.h); ctx.lineTo(tr.x - tw / 2 + tr.lean * tr.h, top); ctx.lineTo(tr.x + tw / 2 + tr.lean * tr.h, top); ctx.lineTo(tr.x + bw / 2, tr.ground + 0.02 * tr.h); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    lobes(dark, 0, 0, 1);
    lobes(mid, -0.07 * tr.r, -0.09 * tr.r, 0.86);
    if (hp > 14) {
      ctx.save(); ctx.globalAlpha *= Z.lod(v, tr.h, 14, 40);
      lobes(light, -0.2 * tr.r, -0.24 * tr.r, 0.5, tr.lobes.slice(0, 3));
      ctx.restore();
    }
    if (hp > 220) {
      // 叶团：几百像素高的树冠里出现一簇簇亮暗相间的小团，像叶子的大轮廓
      const a = Z.lod(v, tr.h, 220, 420);
      ctx.save(); ctx.globalAlpha *= a;
      lobes(dark, 0, 0, 1, tr.clumps.filter((q) => q[0] + q[1] > 0.25));
      lobes(light, 0, 0, 0.85, tr.clumps.filter((q) => q[0] + q[1] < -0.35));
      ctx.restore();
    }
  };

  // —— 叶子 ——
  /**
   * 叶子的几何（叶子自己的坐标系：a 沿主脉从叶基到叶尖，b 横向，单位米）。只算一次。
   * @param {number} len 叶长 @param {number} wid 叶宽 @param {number} [n=6] 每侧侧脉条数
   * @returns {{len:number, wid:number, half:(u:number)=>number, outline:number[][], veins:number[][][]}} veins 每条侧脉是一串点（两侧交替）
   */
  Z.leafGeom = function (len, wid, n = 6) {
    const half = (u) => (wid / 2) * Math.pow(Math.sin(Math.PI * Math.pow(wk.clamp(u), 0.8)), 0.85);
    const outline = [];
    for (let i = 0; i <= 32; i++) outline.push([(i / 32) * len, half(i / 32)]);
    for (let i = 32; i >= 0; i--) outline.push([(i / 32) * len, -half(i / 32)]);
    const veins = [];
    for (let k = 0; k < n; k++) for (const sg of [1, -1]) {
      const u0 = 0.12 + (k * 0.7) / (n - 1) + (sg < 0 ? 0.035 : 0), u1 = Math.min(0.97, u0 + 0.22 * (1 - u0) + 0.06), pts = [];
      for (let j = 0; j <= 12; j++) { const q = j / 12, u = wk.lerp(u0, u1, q); pts.push([u * len, sg * half(u) * 0.86 * Math.pow(q, 0.8)]); }
      veins.push(pts);
    }
    return { len, wid, half, outline, veins };
  };
  /** 叶子坐标 → 世界坐标。lf：{ g: leafGeom, x, y 叶基位置, ang 主脉方向（0 朝右，正角顺时针） }。 */
  Z.leafPt = (lf, a, b) => { const c = Math.cos(lf.ang), s = Math.sin(lf.ang); return [lf.x + a * c - b * s, lf.y + a * s + b * c]; };
  /** 放一片叶子，让它自己坐标里的点 (a, b) 正好落在世界原点（焦点）。 */
  Z.leafAt = (g, ang, a, b) => { const c = Math.cos(ang), s = Math.sin(ang); return { g, ang, x: -(a * c - b * s), y: -(a * s + b * c) }; };
  /** 叶片轮廓路径（世界坐标里），给裁切用。 */
  Z.leafPath = function (ctx, lf) {
    ctx.beginPath();
    lf.g.outline.forEach(([a, b], i) => { const [x, y] = Z.leafPt(lf, a, b); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.closePath();
  };
  /**
   * 一片扁平叶子：两半一明一暗的叶面、叶柄、主脉与侧脉（侧脉在屏幕上够大才画）。
   * @param {{g:object, x:number, y:number, ang:number, color?:string, shade?:string, vein?:string, petiole?:number, alpha?:number, inner?:(ctx)=>void}} lf
   *   inner 在叶面和叶脉之间画（已裁切到叶片），给叶脉网、气孔这类更细一级的细节用
   */
  Z.leaf = function (ctx, v, lf) {
    const g = lf.g, lp = g.len * v.k;
    if (lp < 1.2) return;
    const P = (a, b) => Z.leafPt(lf, a, b), poly = (pts) => { ctx.beginPath(); pts.forEach(([a, b], i) => { const [x, y] = P(a, b); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); };
    ctx.save();
    if (lf.alpha !== undefined) ctx.globalAlpha *= lf.alpha;
    ctx.lineCap = ctx.lineJoin = 'round';
    if (lf.petiole) { ctx.strokeStyle = C.trunk; ctx.lineWidth = 0.035 * g.wid; poly([[-lf.petiole, 0], [0.02 * g.len, 0]]); ctx.stroke(); }
    ctx.fillStyle = lf.color || C.leaf;
    poly(g.outline); ctx.closePath(); ctx.fill();
    ctx.fillStyle = lf.shade || C.leafShade;
    poly(g.outline.slice(33)); ctx.closePath(); ctx.fill();
    if (lf.inner) { ctx.save(); Z.leafPath(ctx, lf); ctx.clip(); lf.inner(ctx); ctx.restore(); }
    if (lp > 30) {
      ctx.globalAlpha *= Z.lod(v, g.len, 30, 90);
      ctx.strokeStyle = lf.vein || C.leafVein;
      ctx.lineWidth = 0.0028 * g.len;
      for (const pts of g.veins) { poly(pts); ctx.stroke(); }
      // 主脉：叶基粗、叶尖细，用几段越来越细的线画
      for (let i = 0; i < 4; i++) { ctx.lineWidth = (0.012 - 0.0024 * i) * g.len; poly([[(i / 4) * 0.95 * g.len, 0], [((i + 1) / 4) * 0.95 * g.len, 0]]); ctx.stroke(); }
    }
    ctx.restore();
  };

  // —— 更细一级：叶脉网与气孔 ——
  const hash = (i, j, seed) => { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 2246822519)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const node = (i, j, p, jit, seed) => [(i + (hash(i, j, seed) - 0.5) * 2 * jit) * p, (j + (hash(j, i, seed + 7) - 0.5) * 2 * jit) * p];
  // 看得见的范围在转过 rot 的网格坐标里的包围盒 [x0, y0, x1, y1]
  const gridBox = (v, rot) => {
    const c = Math.cos(rot), sn = Math.sin(rot), xs = [], ys = [];
    for (const [x, y] of [[v.x0, v.y0], [v.x1, v.y0], [v.x0, v.y1], [v.x1, v.y1]]) { xs.push(x * c + y * sn); ys.push(-x * sn + y * c); }
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  /**
   * 叶脉网：一张随机抖动的网格，连成一个个小网眼（世界坐标里调用，通常放在 leaf 的 inner 里）。
   * 只取看得见的格子，网眼在屏幕上小于 minPx 像素时不画。可选给网眼填两种相近的色。
   * @param {{pitch:number, width:number, color:string, fills?:string[], keep?:number, jit?:number, rot?:number, bend?:number, seed?:number, minPx?:number}} o pitch / width 单位米；keep 每条边保留的概率（< 1 时有断开的游离脉梢）；rot 网格整体转角，两层网错开角度就不像方格纸；bend 每条边弯曲的幅度（网眼边长的比例，默认 0.25）
   */
  Z.mesh = function (ctx, v, o) {
    const p = o.pitch, px = p * v.k, jit = o.jit ?? 0.32, seed = o.seed ?? 1, keep = o.keep ?? 1;
    if (px < (o.minPx ?? 8)) return;
    const g = gridBox(v, o.rot || 0), i0 = Math.floor(g[0] / p) - 1, i1 = Math.ceil(g[2] / p) + 1, j0 = Math.floor(g[1] / p) - 1, j1 = Math.ceil(g[3] / p) + 1;
    if ((i1 - i0) * (j1 - j0) > 30000) return;
    ctx.save(); ctx.rotate(o.rot || 0);
    if (o.fills) {
      o.fills.forEach((col, fi) => {
        ctx.fillStyle = col; ctx.beginPath();
        for (let i = i0; i < i1; i++) for (let j = j0; j < j1; j++) {
          if (Math.floor(hash(i, j, seed + 3) * o.fills.length) !== fi) continue;
          const a = node(i, j, p, jit, seed), b = node(i + 1, j, p, jit, seed), c = node(i + 1, j + 1, p, jit, seed), d = node(i, j + 1, p, jit, seed);
          ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath();
        }
        ctx.fill();
      });
    }
    ctx.strokeStyle = o.color; ctx.lineWidth = o.width; ctx.lineCap = 'round'; ctx.beginPath();
    const bend = (o.bend ?? 0.25) * p, edge = (a, b, hb) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, q = (hb - 0.5) * 2 * bend; ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(mx - (dy / d) * q, my + (dx / d) * q, b[0], b[1]); };
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const a = node(i, j, p, jit, seed);
      if (hash(i, j, seed + 11) < keep) edge(a, node(i + 1, j, p, jit, seed), hash(i, j, seed + 17));
      if (hash(i, j, seed + 13) < keep) edge(a, node(i, j + 1, p, jit, seed), hash(i, j, seed + 19));
    }
    ctx.stroke();
    ctx.restore();
  };
  /**
   * 气孔：叶面上一对对豆形的保卫细胞（世界坐标里调用）。每个格子按 keep 的概率放一个，方向随机。
   * @param {{pitch:number, size:number, keep?:number, seed?:number, color?:string, slit?:string, minPx?:number}} o pitch / size 单位米
   */
  Z.stomata = function (ctx, v, o) {
    const p = o.pitch, sz = o.size, seed = o.seed ?? 5;
    if (sz * v.k < (o.minPx ?? 5)) return;
    const i0 = Math.floor(v.x0 / p) - 1, i1 = Math.ceil(v.x1 / p) + 1, j0 = Math.floor(v.y0 / p) - 1, j1 = Math.ceil(v.y1 / p) + 1;
    if ((i1 - i0) * (j1 - j0) > 20000) return;
    const cells = [];
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (hash(i, j, seed) < (o.keep ?? 0.4)) cells.push([...node(i, j, p, 0.35, seed + 1), hash(j, i, seed + 2) * Math.PI]);
    ctx.fillStyle = o.color || C.guard; ctx.beginPath();
    for (const [x, y, a] of cells) for (const sg of [-1, 1]) { const c = Math.cos(a), s = Math.sin(a), ox = -s * sg * sz * 0.3, oy = c * sg * sz * 0.3; ctx.moveTo(x + ox + c * sz, y + oy + s * sz); ctx.ellipse(x + ox, y + oy, sz, sz * 0.36, a, 0, TAU); }
    ctx.fill();
    ctx.strokeStyle = o.slit || C.tissue; ctx.lineWidth = sz * 0.14; ctx.lineCap = 'round'; ctx.beginPath();
    for (const [x, y, a] of cells) { const c = Math.cos(a) * sz * 0.62, s = Math.sin(a) * sz * 0.62; ctx.moveTo(x - c, y - s); ctx.lineTo(x + c, y + s); }
    ctx.stroke();
  };

  // —— 屏幕上的标尺与文字 ——
  const UNITS = [[1e-3, '毫米'], [1e-2, '厘米'], [1, '米'], [1e3, '千米']];
  /** 把米数写成「3.2 厘米」「1 千米」：选不小于 1 的最大单位，保留 digits 位有效数字。 */
  Z.fmt = function (m, digits = 2) {
    let u = UNITS[0];
    for (const x of UNITS) if (m >= x[0] * 0.9999) u = x;
    const val = m / u[0], d = Math.max(0, digits - 1 - Math.floor(Math.log10(val) + 1e-9));
    return `${Number(val.toFixed(Math.min(3, d)))} ${u[1]}`;
  };
  const card = (ctx, x, y, w, h, r, a = 0.9) => { ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = C.card; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); ctx.restore(); };
  const text = (ctx, str, x, y, o) => { ctx.save(); ctx.font = wk.font(o.family || 'Noto Sans SC', Math.round(o.size), o.weight || '500'); ctx.fillStyle = o.color || C.ink; ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'middle'; ctx.fillText(str, x, y); ctx.restore(); };

  /**
   * 数量级刻度：竖着的一根对数尺，每个数量级一格，随变焦滚动；正中一个橙色指针指着当前尺度，旁边是读数。
   * stops 是各级的名字（叶脉、叶子……），写在它的数量级旁边，滚到指针附近时加深。
   * @param {{l:number, stops:{at:number, name:string}[], x?:number, top?:number, bottom?:number, pitch?:number, u:number}} o
   *   l 当前尺度（log10 米）；x 尺的位置；top / bottom 尺的上下端（像素）；pitch 一个数量级多少像素
   */
  Z.ruler = function (ctx, s, o) {
    const u = o.u, x = o.x ?? s.W - 170 * u, top = o.top ?? 0.14 * s.H, bot = o.bottom ?? 0.86 * s.H, mid = (top + bot) / 2, P = o.pitch ?? 150 * u, l = o.l;
    const yOf = (q) => mid + (l - q) * P, fadeY = (y) => wk.smoothstep(top, top + 60 * u, y) * (1 - wk.smoothstep(bot - 60 * u, bot, y));
    card(ctx, x - 130 * u, top - 26 * u, 270 * u, bot - top + 52 * u, 18 * u, 0.85);
    ctx.save();
    ctx.strokeStyle = C.ink; ctx.lineCap = 'round';
    ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bot); ctx.stroke();
    for (let n = Math.floor(l - (mid - top) / P) - 1; n <= Math.ceil(l + (bot - mid) / P) + 1; n++) {
      for (let m = 1; m < 10; m++) {
        const q = n + Math.log10(m), y = yOf(q), a = fadeY(y);
        if (a <= 0) continue;
        ctx.globalAlpha = a * (m === 1 ? 1 : 0.55);
        ctx.lineWidth = (m === 1 ? 3 : 2) * u;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (m === 1 ? 26 : m === 5 ? 16 : 10) * u, y); ctx.stroke();
        if (m === 1) text(ctx, Z.fmt(Math.pow(10, n), 1), x + 34 * u, y, { size: 19 * u, color: C.inkSoft, family: 'Noto Sans SC' });
      }
    }
    for (const st of o.stops) {
      const y = yOf(st.at), a = fadeY(y);
      if (a <= 0) continue;
      const near = 1 - wk.smoothstep(0.25, 0.8, Math.abs(st.at - l));
      ctx.globalAlpha = a * (0.4 + 0.6 * near);
      text(ctx, st.name, x - 22 * u, y, { size: (24 + 6 * near) * u, align: 'right', weight: near > 0.5 ? '700' : '500' });
    }
    ctx.restore();
    // 指针与读数
    ctx.save();
    ctx.fillStyle = C.pointer; ctx.strokeStyle = C.pointer; ctx.lineWidth = 3 * u;
    ctx.beginPath(); ctx.moveTo(x - 4 * u, mid); ctx.lineTo(x - 20 * u, mid - 10 * u); ctx.lineTo(x - 20 * u, mid + 10 * u); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x, mid); ctx.lineTo(x + 26 * u, mid); ctx.stroke();
    ctx.restore();
    card(ctx, x - 130 * u, bot + 40 * u, 270 * u, 64 * u, 14 * u, 0.92);
    text(ctx, '当前尺度', x - 112 * u, bot + 72 * u, { size: 19 * u, color: C.inkSoft });
    text(ctx, '约 ' + Z.fmt(Math.pow(10, l), 2), x + 118 * u, bot + 72 * u, { size: 27 * u, align: 'right', weight: '700' });
  };

  /**
   * 比例尺：一根黑白相间的尺，长度取 1、2、5 × 10ⁿ 米里最短、又不短于 minPx 的那个，变焦时尺子伸长，到 2.5 倍就换下一档。
   * @param {{x:number, y:number, minPx?:number, u:number, note?:string}} o (x, y) 左端；note 写在尺子下方的说明（如「示意」）
   */
  Z.scalebar = function (ctx, s, v, o) {
    const u = o.u, min = (o.minPx ?? 120) * u, e = Math.floor(Math.log10(min / v.k));
    let N = Math.pow(10, e + 2);
    for (const q of [1, 2, 5, 10, 20]) if (q * Math.pow(10, e) * v.k >= min) { N = q * Math.pow(10, e); break; }
    const w = N * v.k, h = 12 * u;
    card(ctx, o.x - 22 * u, o.y - 50 * u, Math.max(w, 120 * u) + 150 * u, 92 * u, 14 * u, 0.88);
    ctx.save();
    ctx.fillStyle = C.card; ctx.fillRect(o.x, o.y, w, h);
    ctx.fillStyle = C.ink;
    for (let i = 0; i < 4; i += 2) ctx.fillRect(o.x + (i * w) / 4, o.y, w / 4, h);
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2 * u; ctx.strokeRect(o.x, o.y, w, h);
    ctx.restore();
    text(ctx, Z.fmt(N, 1), o.x, o.y - 22 * u, { size: 24 * u, weight: '700' });
    if (o.note) Z.tag(ctx, o.note, o.x + Math.max(w, 120 * u) + 22 * u, o.y + h / 2, u);
  };
  /** 小标签（如「示意」）：圆角描边框里一行小字，(x, y) 是左端中线。 */
  Z.tag = function (ctx, str, x, y, u) {
    ctx.save(); ctx.font = wk.font('Noto Sans SC', Math.round(18 * u), '500');
    const w = ctx.measureText(str).width + 20 * u;
    ctx.strokeStyle = C.inkSoft; ctx.lineWidth = 1.5 * u; ctx.beginPath(); ctx.roundRect(x, y - 15 * u, w, 30 * u, 8 * u); ctx.stroke();
    ctx.restore();
    text(ctx, str, x + 10 * u, y + 1 * u, { size: 18 * u, color: C.inkSoft });
  };
  /** 片名卡：左上角一张卡片，主标题加一行小字；alpha 控制出现与消失。 */
  Z.title = function (ctx, s, o) {
    if (!(o.alpha > 0)) return;
    const u = o.u;
    ctx.save(); ctx.globalAlpha *= o.alpha;
    ctx.font = wk.font('Noto Sans SC', Math.round(44 * u), '700');
    const w = Math.max(ctx.measureText(o.text).width, 200 * u) + 64 * u;
    card(ctx, o.x, o.y, w, (o.sub ? 118 : 86) * u, 18 * u, 0.92);
    text(ctx, o.text, o.x + 32 * u, o.y + 44 * u, { size: 44 * u, weight: '700' });
    if (o.sub) text(ctx, o.sub, o.x + 32 * u, o.y + 90 * u, { size: 22 * u, color: C.inkSoft });
    ctx.restore();
  };
})();
