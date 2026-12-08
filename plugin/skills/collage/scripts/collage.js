/* 拼贴 · 风格积木 —— 挂在 wk.collage 下。依赖 wk.c2d（canvas2d）、wk.post（film-post 的 halftone）。
 * 剪刀与胶水的混合媒介拼贴：牛皮纸、报纸纹、方格纸、彩色卡纸、网点纸、星空报纸层层叠放；
 * 纸片边缘是剪刀剪的直边或手撕的毛边（撕边露出白色纤维），每层有轻微投影；
 * 黑白网点化的物件剪影（代码画的）、胶带、订书钉、手写涂鸦、贴纸字母。
 * 用法：
 *   const C = wk.collage, K = C.palette, T = C.onTwos(t);        // 一拍二：每两帧换一次画面
 *   C.table(ctx, s); C.page(ctx, { x: 60, y: 40, w: 1800, h: 1000 });
 *   C.piece(ctx, { id: 'sky', x: 1010, y: 430, w: 980, h: 560, rot: -0.035, material: 'card', color: K.blue, edges: 'cctc', k: C.stick(T, 4.0), t: T });
 *   C.cutout(ctx, { id: 'bike', kind: 'bicycle', x: 930, y: 720, w: 440, h: 270, k: C.stick(T, 5.8), t: T });
 *   C.tape(ctx, { x, y, w: 160, h: 44, rot: 0.6, k: C.stick(T, 11.2) });
 *   C.scribble(ctx, { pts, k: wk.seg(T, 12.3, 12.9), color: K.red });
 * 坐标都是设计像素（示范片在 1920×1080 的设计坐标里画，由取景统一缩放）。随机只来自 seed / id。
 * 纹理与纸片图像按尺寸缓存；C.res 为缓存的分辨率倍数（镜头推得近时调大，避免糊）。
 */
(function () {
  'use strict';
  const C = (wk.collage = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  C.palette = {
    table: '#2B2723', // 桌面
    kraft: '#C49A6C', // 牛皮纸
    news: '#ECE6D6', // 报纸
    newsInk: '#5A554D',
    grid: '#F3F0E6', // 方格纸
    gridLine: '#8DB8D3',
    fiber: '#FBF8F1', // 撕边露出的白纤维、剪影的白边
    back: '#E9E1D0', // 纸背
    red: '#E04A3A',
    blue: '#2F5DA8',
    yellow: '#F4C430',
    teal: '#2A9D8F',
    pink: '#F29CB5',
    orange: '#F08A2E',
    navy: '#1E2A4A',
    black: '#1C1A19',
    tape: '#E8D9A8',
  };
  const K = C.palette;
  C.res = 1; // 纸片纹理的缓存倍数
  C.base = 1; // 桌面、整页底的缓存倍数

  const hashStr = (s) => { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return h; };
  C.hash = hashStr;
  const rgba = (h, a) => `rgba(${parseInt(h.slice(1, 3), 16)},${parseInt(h.slice(3, 5), 16)},${parseInt(h.slice(5, 7), 16)},${a})`;

  // ───────────── 时间 ─────────────
  /** 一拍二：把时间量化到每秒 fps 张（缺省 15，即 30fps 下每两帧换一张）。 */
  C.onTwos = (t, fps = 15) => Math.floor(t * fps + 1e-6) / fps;
  /** 贴上进度：从 t0 起 dur 秒 0 → 1。 */
  C.stick = (t, t0, dur = 0.34) => wk.clamp((t - t0) / dur);
  /**
   * 「啪」地贴上：k 0..1 → { scale, dy, rot, lift, alpha }。前 60% 从手里落下（放大、抬高、投影远），
   * 落下后轻轻回弹。
   */
  C.slap = function (k) {
    if (k <= 0) return null;
    const land = wk.clamp(k / 0.6), up = Math.pow(1 - land, 1.4);
    const bounce = k > 0.6 ? Math.sin(((k - 0.6) / 0.4) * Math.PI) : 0;
    return { scale: 1 + 0.16 * up - 0.025 * bounce, dy: -36 * up, rot: 0.06 * up, lift: up, alpha: 1 };
  };
  /** 逐帧定格的轻微「抖」：每个量化时刻、每张纸片各自一点点位移与转角（像一帧帧重新摆过）。 */
  C.boil = function (id, t, amp = 0.7) {
    const r = wk.rng((hashStr(id) ^ Math.imul(Math.round(t * 15) + 1, 2654435761)) >>> 0);
    return [(r() - 0.5) * 2 * amp, (r() - 0.5) * 2 * amp, (r() - 0.5) * 0.003 * amp];
  };

  // ───────────── 纹理（缓存） ─────────────
  function tex(key, w, h, draw, res) {
    const R = res ?? C.res, cw = Math.ceil(w * R), ch = Math.ceil(h * R);
    return wk.c2d.cached(`collage-${key}-${cw}x${ch}`, cw, ch, (g) => { g.scale(R, R); draw(g, w, h); });
  }
  function paperBase(g, w, h, color, seed, o = {}) {
    g.drawImage(wk.c2d.paper(Math.ceil(w), Math.ceil(h), { color, seed, mottle: o.mottle ?? 0.03, fibers: o.fibers ?? 60, grain: o.grain ?? 0.04 }), 0, 0, w, h);
  }
  /** 看不清内容的假文字：一行行长短不一的灰条（按词分段）。 */
  function greek(g, x, y, w, h, o) {
    const r = wk.rng(o.seed), lh = o.line ?? 13, th = o.thick ?? 4;
    g.fillStyle = o.color;
    for (let yy = y; yy < y + h - lh * 0.5; yy += lh) {
      let xx = x + (r() < 0.12 ? lh * 1.5 : 0);
      const end = x + w - (r() < 0.15 ? w * (0.2 + 0.5 * r()) : 0);
      while (xx < end) {
        const ww = Math.min(end - xx, 8 + r() * 34);
        g.fillRect(xx, yy, ww, th);
        xx += ww + 4 + r() * 3;
      }
    }
  }
  /** 报纸版面：大标题条、分栏假文字、一块网点照片。 */
  function newsLayout(g, w, h, seed, ink, bg) {
    const r = wk.rng(seed), m = 18, cols = Math.max(2, Math.round(w / 170)), gw = (w - m * 2 - (cols - 1) * 14) / cols;
    g.fillStyle = ink;
    let y = m;
    // 标题：两三段粗条
    const hb = Math.min(28, h * 0.08);
    let x = m;
    while (x < w - m - 30) { const ww = Math.min(w - m - x, 40 + r() * 90); g.fillRect(x, y, ww, hb); x += ww + 12; }
    y += hb + 14;
    g.fillRect(m, y, w - m * 2, 2);
    y += 10;
    for (let c = 0; c < cols; c++) {
      const cx = m + c * (gw + 14);
      let cy = y;
      if (c === (seed % cols) && h - y > 160) {
        // 网点照片
        const ph = Math.min(150, (h - y) * 0.45);
        g.fillStyle = bg;
        g.fillRect(cx, cy, gw, ph);
        wk.post.halftone(g, { x: cx, y: cy, w: gw, h: ph, step: 6, color: ink, density: (px, py) => 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(px * 0.04 + seed) * Math.cos(py * 0.05)) });
        cy += ph + 10;
        g.fillStyle = ink;
      }
      g.fillRect(cx, cy, gw * (0.6 + 0.3 * r()), 9);
      cy += 18;
      greek(g, cx, cy, gw, h - cy - m, { seed: seed * 7 + c, color: ink });
    }
  }

  /**
   * 材质：kraft 牛皮纸、news 报纸、grid 方格纸、card 彩色卡纸、dots 网点纸、stars 星空报纸、back 纸背。
   * 返回缓存的画布（设计尺寸 w×h，内部按 C.res 放大）。
   */
  C.material = function (kind, w, h, o = {}) {
    const seed = o.seed ?? 1, col = o.color;
    return tex(`${kind}-${col || ''}-${o.dot || ''}-${seed}-${Math.round(w)}x${Math.round(h)}-${o.res ?? C.res}`, w, h, (g) => {
      if (kind === 'kraft') { paperBase(g, w, h, col || K.kraft, seed, { mottle: 0.06, fibers: Math.round(w * h / 4000), grain: 0.07 }); }
      else if (kind === 'news') { paperBase(g, w, h, col || K.news, seed, { mottle: 0.04, fibers: 30 }); newsLayout(g, w, h, seed, rgba(K.newsInk, 0.75), K.news); }
      else if (kind === 'grid') {
        paperBase(g, w, h, col || K.grid, seed, { mottle: 0.02, fibers: 20 });
        for (let i = 0, x = 6; x < w; x += 22, i++) { g.fillStyle = rgba(K.gridLine, i % 5 ? 0.45 : 0.85); g.fillRect(x, 0, i % 5 ? 1 : 1.6, h); }
        for (let i = 0, y = 6; y < h; y += 22, i++) { g.fillStyle = rgba(K.gridLine, i % 5 ? 0.45 : 0.85); g.fillRect(0, y, w, i % 5 ? 1 : 1.6); }
      } else if (kind === 'dots') {
        paperBase(g, w, h, col || K.teal, seed, { mottle: 0.03, fibers: 20, grain: 0.03 });
        wk.post.halftone(g, { x: 0, y: 0, w, h, step: o.step ?? 16, color: o.dot || rgba(K.black, 0.55), density: () => o.density ?? 0.32 });
      } else if (kind === 'stars') {
        paperBase(g, w, h, col || K.navy, seed, { mottle: 0.05, fibers: 10, grain: 0.05 });
        newsLayout(g, w, h, seed, 'rgba(150,170,220,0.22)', col || K.navy);
        const r = wk.rng(seed + 9);
        for (let i = 0; i < w * h / 1800; i++) {
          const x = r() * w, y = r() * h, s = r();
          g.fillStyle = s > 0.93 ? K.yellow : '#FFFFFF';
          if (s > 0.86) { starPath(g, x, y, 5 + s * 6, 2 + s * 2, 5); g.fill(); }
          else { g.beginPath(); g.arc(x, y, 0.8 + s * 1.8, 0, TAU); g.fill(); }
        }
      } else if (kind === 'back') { paperBase(g, w, h, col || K.back, seed, { mottle: 0.04, fibers: 80, grain: 0.05 }); }
      else { paperBase(g, w, h, col || K.red, seed, { mottle: 0.025, fibers: 30, grain: 0.035 }); }
      if (o.draw) o.draw(g, w, h);
    }, o.res);
  };

  // ───────────── 纸片外形 ─────────────
  /**
   * 纸片轮廓：edges 为四条边（上右下左）各自的 'c' 剪刀直边或 't' 手撕毛边，如 'cctc'；shape 'circle' 为剪成的圆。
   * 返回 { face, rim }：face 为纸面，rim 为撕边外露的白纤维外缘（剪边处两者相同）。坐标以纸片中心为原点。
   */
  C.outline = function (w, h, edges = 'cccc', seed = 1, shape = 'rect') {
    const nz = wk.noise(seed), r = wk.rng(seed + 3);
    const face = [], rim = [];
    if (shape === 'circle') {
      const R = Math.min(w, h) / 2, n = 40;
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU, rr = R * (1 + (r() - 0.5) * 0.012); face.push([Math.cos(a) * rr, Math.sin(a) * rr]); rim.push(face[i]); }
      return { face, rim };
    }
    const cs = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [x + (r() - 0.5) * 3, y + (r() - 0.5) * 3]);
    for (let e = 0; e < 4; e++) {
      const a = cs[e], b = cs[(e + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const nx = (b[1] - a[1]) / len, ny = -(b[0] - a[0]) / len; // 朝外的法线
      if ((edges[e] || 'c') === 't') {
        const n = Math.max(4, Math.round(len / 6));
        for (let i = 0; i < n; i++) {
          const u = i / n, px = a[0] + (b[0] - a[0]) * u, py = a[1] + (b[1] - a[1]) * u;
          const big = nz.n1(e * 50 + u * len * 0.03) * 5, fine = (r() - 0.5) * 3.2;
          const inset = Math.max(1.5, 5 + big + fine), out = 1.5 + Math.abs(nz.n1(e * 90 + u * len * 0.08)) * 4 + r() * 1.5;
          face.push([px - nx * inset, py - ny * inset]);
          rim.push([px + nx * (out - 3), py + ny * (out - 3)]);
        }
      } else { face.push(a); rim.push(a); }
    }
    return { face, rim };
  };
  const polyPath = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
  C.polyPath = polyPath;

  /** 撕边上的短纤维（白色细毛），画在 rim 与 face 之间。 */
  function fibers(g, rim, seed) {
    const r = wk.rng(seed + 17);
    g.strokeStyle = rgba(K.fiber, 0.9);
    g.lineWidth = 0.8;
    g.beginPath();
    for (let i = 0; i < rim.length; i += 2) {
      if (r() < 0.5) continue;
      const [x, y] = rim[i], a = r() * TAU, l = 2 + r() * 4;
      g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    }
    g.stroke();
  }

  /**
   * 纸片图像（缓存）：撕边白纤维 + 材质纸面 + 内容 draw(g, w, h)（纸面坐标，左上为原点，已裁在纸面内）。
   * @returns {{img:HTMLCanvasElement, m:number, ol:{face:number[][], rim:number[][]}}} m 为四周留白
   */
  C.pieceImage = function (o) {
    const w = o.w, h = o.h, m = 14, seed = o.seed ?? hashStr(o.id || 'p');
    const ol = C.outline(w, h, o.edges, seed, o.shape);
    const img = tex(`piece-${o.id}-${o.material}-${o.color || ''}-${o.edges}-${o.shape || ''}-${seed}`, w + m * 2, h + m * 2, (g) => {
      g.translate(m + w / 2, m + h / 2);
      polyPath(g, ol.rim);
      g.fillStyle = K.fiber;
      g.fill();
      fibers(g, ol.rim, seed);
      g.save();
      polyPath(g, ol.face);
      g.clip();
      g.drawImage(C.material(o.material, w, h, { seed, color: o.color, dot: o.dot, step: o.step, density: o.density, res: o.res }), -w / 2, -h / 2, w, h);
      if (o.draw) { g.translate(-w / 2, -h / 2); o.draw(g, w, h); }
      g.restore();
    }, o.res);
    return { img, m, ol };
  };

  /** 把一张缓存图按贴上进度、定格抖动画到 (x, y)，带投影。 */
  function place(ctx, o, img, iw, ih, draw) {
    const sl = o.k === undefined ? { scale: 1, dy: 0, rot: 0, lift: 0, alpha: 1 } : C.slap(o.k);
    if (!sl) return null;
    const [bx, by, br] = o.t !== undefined && o.boil !== 0 ? C.boil(o.id || 'p', o.t, o.boil ?? 0.7) : [0, 0, 0];
    const sd = o.side ?? 1;
    ctx.save();
    ctx.translate(o.x + bx, o.y + by + sl.dy);
    ctx.rotate((o.rot ?? 0) + br + sl.rot * sd);
    ctx.scale(sl.scale, sl.scale);
    ctx.globalAlpha *= sl.alpha;
    const sh = o.shadow ?? 1;
    ctx.shadowColor = `rgba(30,18,8,${0.32 * sh})`;
    ctx.shadowBlur = (6 + 22 * sl.lift) * sh;
    ctx.shadowOffsetX = (3 + 16 * sl.lift) * sh;
    ctx.shadowOffsetY = (5 + 26 * sl.lift) * sh;
    if (draw) draw(ctx);
    else ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
    ctx.restore();
    return sl;
  }

  /**
   * 纸片：材质 + 剪 / 撕的边 + 投影，按 k「啪」地贴上，按 t 逐帧轻抖。
   * @param {{id:string, x:number, y:number, w:number, h:number, rot?:number, material:string, color?:string, edges?:string, shape?:string, k?:number, t?:number, draw?:Function, shadow?:number, boil?:number, seed?:number}} o
   */
  C.piece = function (ctx, o) {
    const P = C.pieceImage(o);
    return place(ctx, o, P.img, o.w + P.m * 2, o.h + P.m * 2);
  };

  /**
   * 撕开一角：沿 A → B 的毛边撕开，A/B 为纸片局部坐标（中心为原点），离纸心远的一侧是翻起的角；
   * k 0..1 为翻起的程度（0 未撕，1 完全翻折过来露出纸背）。下面一层要先画好。
   * part：'base' 只画留下的部分，'flap' 只画翻起的角（翻起的角压在后贴的纸片上面时，最后再画它）；缺省两者都画。
   */
  C.peel = function (ctx, o, k, part) {
    const P = C.pieceImage(o), iw = o.w + P.m * 2, ih = o.h + P.m * 2;
    const [ax, ay] = o.a, [bx, by] = o.b;
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    let nx = -uy, ny = ux;
    if (-(ax * nx + ay * ny) > 0) { nx = -nx; ny = -ny; } // 法线指向翻起的一侧（离纸心远）
    const nz = wk.noise((o.seed ?? hashStr(o.id)) + 77), r = wk.rng((o.seed ?? hashStr(o.id)) + 78);
    // 毛边撕线（两头延长到纸外）
    const tear = [], tear2 = [], n = Math.round(L / 5) + 16;
    for (let i = 0; i <= n; i++) {
      const u = -0.25 + (i / n) * 1.5, j = nz.n1(u * L * 0.04) * 7 + (r() - 0.5) * 3;
      tear.push([ax + dx * u + nx * j, ay + dy * u + ny * j]);
      tear2.push([ax + dx * u + nx * (j - 4 - r() * 4), ay + dy * u + ny * (j - 4 - r() * 4)]);
    }
    const far = 4000;
    const side = (pts, s) => { const a = pts[0], b = pts[pts.length - 1]; return [...pts, [b[0] + nx * far * s, b[1] + ny * far * s], [a[0] + nx * far * s, a[1] + ny * far * s]]; };
    const keepFace = side(tear2, -1), keepRim = side(tear, -1), flap = side(tear, 1);
    const kk = wk.clamp(k), c = Math.cos(kk * Math.PI);
    return place(ctx, o, P.img, iw, ih, (g) => {
      if (part !== 'flap') {
      // 留下的部分：撕线一侧露白纤维，纸面再往里缩一点
      g.save();
      polyPath(g, keepRim); g.clip();
      g.save(); polyPath(g, keepFace); g.clip(); g.drawImage(P.img, -iw / 2, -ih / 2, iw, ih); g.restore();
      g.shadowColor = 'transparent';
      g.save(); polyPath(g, P.ol.face); g.clip();
      g.beginPath(); keepRim.slice(0, tear.length).forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      for (let i = tear2.length - 1; i >= 0; i--) g.lineTo(tear2[i][0], tear2[i][1]);
      g.closePath();
      g.fillStyle = K.fiber; g.fill();
      g.restore();
      g.restore();
      }
      if (part === 'base') return;
      // 翻起的角：以撕线为轴压扁、翻过来（越过 90° 后画纸背）
      if (kk >= 1 && o.drop) return;
      g.save();
      const ang = Math.atan2(uy, ux), flip = (nx * -uy + ny * ux) > 0 ? 1 : -1;
      g.translate(ax, ay); g.rotate(ang); g.scale(1, c); g.rotate(-ang); g.translate(-ax, -ay);
      g.shadowColor = `rgba(30,18,8,${0.25 + 0.15 * Math.sin(kk * Math.PI)})`;
      g.shadowBlur = 8 + 14 * Math.sin(kk * Math.PI);
      g.shadowOffsetX = 4 * flip; g.shadowOffsetY = 6;
      polyPath(g, flap); g.clip();
      if (c >= 0) g.drawImage(P.img, -iw / 2, -ih / 2, iw, ih);
      else {
        polyPath(g, P.ol.rim); g.fillStyle = K.fiber; g.fill();
        g.save(); polyPath(g, P.ol.face); g.clip();
        g.shadowColor = 'transparent';
        g.drawImage(C.material('back', o.w, o.h, { seed: 5 }), -o.w / 2, -o.h / 2, o.w, o.h);
        // 纸背上靠近折线的一道暗，像纸弯过来
        g.fillStyle = 'rgba(80,60,30,0.12)';
        polyPath(g, side(tear.map(([x, y]) => [x + nx * 14, y + ny * 14]), -1)); g.fill();
        g.restore();
      }
      g.restore();
    });
  };

  // ───────────── 网点剪影 ─────────────
  // 物件先画成灰度（代码画的），再转成黑白网点，四周留一圈剪刀剪出的白边。
  const OBJ = {
    bicycle(g, w, h) {
      const R = h * 0.3, y = h * 0.66, x1 = w * 0.25, x2 = w * 0.75;
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const x of [x1, x2]) {
        g.strokeStyle = '#111'; g.lineWidth = R * 0.2; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke();
        g.strokeStyle = '#777'; g.lineWidth = R * 0.05; g.beginPath(); g.arc(x, y, R * 0.82, 0, TAU); g.stroke();
        g.strokeStyle = '#555'; g.lineWidth = R * 0.035; g.beginPath();
        for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8); } g.stroke();
        g.fillStyle = '#222'; g.beginPath(); g.arc(x, y, R * 0.12, 0, TAU); g.fill();
      }
      const px = w * 0.47, sx = w * 0.4, hx = w * 0.68, top = h * 0.3;
      g.strokeStyle = '#2a2a2a'; g.lineWidth = R * 0.14;
      g.beginPath(); g.moveTo(x1, y); g.lineTo(px, y); g.lineTo(sx, top); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(px, y); g.lineTo(hx - w * 0.02, top + h * 0.02); g.lineTo(sx, top); g.stroke();
      g.beginPath(); g.moveTo(hx - w * 0.04, top - h * 0.06); g.lineTo(x2, y); g.stroke();
      g.strokeStyle = '#444'; g.lineWidth = R * 0.1;
      g.beginPath(); g.moveTo(hx - w * 0.04, top - h * 0.06); g.lineTo(hx + w * 0.04, top - h * 0.1); g.stroke();
      g.fillStyle = '#333'; g.beginPath(); g.ellipse(sx - w * 0.01, top - h * 0.05, w * 0.06, h * 0.03, -0.1, 0, TAU); g.fill();
      g.strokeStyle = '#333'; g.lineWidth = R * 0.08; g.beginPath(); g.moveTo(sx, top); g.lineTo(sx - w * 0.005, top - h * 0.05); g.stroke();
      // 车篮
      g.fillStyle = '#666'; g.beginPath(); g.roundRect(hx + w * 0.02, top - h * 0.02, w * 0.13, h * 0.13, 6); g.fill();
      g.strokeStyle = '#222'; g.lineWidth = 2; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(hx + w * 0.02 + i * w * 0.032, top - h * 0.02); g.lineTo(hx + w * 0.02 + i * w * 0.032, top + h * 0.11); g.stroke(); }
      g.fillStyle = '#444'; g.beginPath(); g.arc(px, y, R * 0.18, 0, TAU); g.fill();
    },
    sun(g, w, h) {
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.3;
      g.fillStyle = '#555';
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU, r1 = R * 1.12, r2 = R * (i % 2 ? 1.5 : 1.65);
        g.beginPath(); g.moveTo(cx + Math.cos(a - 0.1) * r1, cy + Math.sin(a - 0.1) * r1); g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); g.lineTo(cx + Math.cos(a + 0.1) * r1, cy + Math.sin(a + 0.1) * r1); g.fill();
      }
      const gr = g.createRadialGradient(cx - R * 0.35, cy - R * 0.35, R * 0.1, cx, cy, R);
      gr.addColorStop(0, '#eee'); gr.addColorStop(1, '#555');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
    },
    mountains(g, w, h) {
      const peaks = [[0.0, 1, 0.25, 0.42, 0.55, 1], [0.3, 1, 0.55, 0.05, 0.85, 1], [0.62, 1, 0.8, 0.3, 1.0, 1]];
      peaks.forEach(([x0, y0, px, py, x1, y1], i) => {
        const gr = g.createLinearGradient(px * w, py * h, px * w + w * 0.15, h);
        gr.addColorStop(0, i === 1 ? '#bbb' : '#999'); gr.addColorStop(1, '#222');
        g.fillStyle = gr;
        g.beginPath(); g.moveTo(x0 * w, y0 * h); g.lineTo(px * w, py * h); g.lineTo(x1 * w, y1 * h); g.closePath(); g.fill();
        // 雪顶
        g.fillStyle = '#f4f4f4';
        g.beginPath(); g.moveTo(px * w, py * h);
        const sw = (x1 - x0) * w * 0.12, sh = (y0 - py) * h * 0.22;
        g.lineTo(px * w + sw, py * h + sh); g.lineTo(px * w + sw * 0.3, py * h + sh * 0.8); g.lineTo(px * w - sw * 0.2, py * h + sh * 1.1); g.lineTo(px * w - sw, py * h + sh); g.closePath(); g.fill();
      });
    },
    moon(g, w, h) {
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.42;
      g.fillStyle = '#ddd'; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(cx + R * 0.45, cy - R * 0.2, R * 0.85, 0, TAU); g.fill();
      g.globalCompositeOperation = 'source-over';
    },
  };
  C.objects = Object.keys(OBJ);

  /**
   * 剪影图像（缓存）：灰度物件 → 黑白网点，外加一圈剪刀剪的白边。
   * @param {string} kind bicycle | sun | mountains | moon
   */
  C.cutoutImage = function (kind, w, h, o = {}) {
    const m = o.margin ?? 9, step = o.step ?? 7;
    return tex(`cut-${kind}-${step}-${m}-${Math.round(w)}x${Math.round(h)}`, w + m * 4, h + m * 4, (g) => {
      const R = C.res, W = Math.ceil((w + m * 4) * R), H = Math.ceil((h + m * 4) * R);
      const { canvas: A, ctx: a } = wk.c2d.offscreen(W, H);
      a.scale(R, R); a.translate(m * 2, m * 2);
      OBJ[kind](a, w, h);
      const data = a.getImageData(0, 0, W, H).data;
      // 白边：把物件在一圈方向上平移叠起来，再整体涂白（多边形近似，像剪刀一刀刀剪出来的）
      const { canvas: M, ctx: mm } = wk.c2d.offscreen(W, H);
      for (let i = 0; i < 12; i++) { const ang = (i / 12) * TAU; mm.drawImage(A, Math.cos(ang) * m * R, Math.sin(ang) * m * R); }
      mm.globalCompositeOperation = 'source-in';
      mm.fillStyle = K.fiber; mm.fillRect(0, 0, W, H);
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(M, 0, 0); g.restore();
      // 网点：按灰度定点径，只落在物件里
      wk.post.halftone(g, {
        x: 0, y: 0, w: w + m * 4, h: h + m * 4, step, angle: Math.PI / 4, color: '#161514',
        density: (x, y) => {
          const px = Math.min(W - 1, Math.max(0, Math.round(x * R))), py = Math.min(H - 1, Math.max(0, Math.round(y * R))), j = (py * W + px) * 4;
          const al = data[j + 3] / 255;
          if (al < 0.5) return 0;
          return 0.08 + 0.92 * (1 - data[j] / 255);
        },
      });
    });
  };

  /**
   * 网点剪影：按 k「啪」地贴上。
   * @param {{id:string, kind:string, x:number, y:number, w:number, h:number, rot?:number, k?:number, t?:number, step?:number}} o
   */
  C.cutout = function (ctx, o) {
    const img = C.cutoutImage(o.kind, o.w, o.h, o), m = o.margin ?? 9;
    return place(ctx, o, img, o.w + m * 4, o.h + m * 4);
  };

  // ───────────── 胶带、订书钉 ─────────────
  /** 胶带：半透明米黄条，两头锯齿撕口，纵向细纹。 */
  C.tape = function (ctx, o) {
    const w = o.w, h = o.h, seed = o.seed ?? hashStr(o.id || 'tape');
    const img = tex(`tape-${seed}-${o.color || ''}-${w}x${h}`, w + 8, h + 8, (g) => {
      const r = wk.rng(seed), pts = [];
      g.translate(4, 4);
      pts.push([4, 0]);
      for (let x = 4; x <= w - 4; x += 12) pts.push([x, r() * 1.5]);
      for (let y = 0; y <= h; y += 5) pts.push([w - 4 + (y / 5) % 2 * 5 - 2 + r() * 2, y]);
      for (let x = w - 4; x >= 4; x -= 12) pts.push([x, h - r() * 1.5]);
      for (let y = h; y >= 0; y -= 5) pts.push([2 + (y / 5) % 2 * 5 - 2 + r() * 2, y]);
      polyPath(g, pts);
      g.fillStyle = rgba(o.color || K.tape, 0.78);
      g.fill();
      g.save(); g.clip();
      for (let x = 6; x < w; x += 3) { g.fillStyle = `rgba(255,255,255,${0.05 + r() * 0.08})`; g.fillRect(x, 0, 1, h); }
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, h * 0.12, w, h * 0.12);
      g.restore();
    });
    return place(ctx, { ...o, shadow: 0.35, boil: o.boil ?? 0.5 }, img, w + 8, h + 8);
  };

  /** 订书钉：两条腿压进纸里，一道亮的金属桥。 */
  C.staple = function (ctx, o) {
    const sl = o.k === undefined ? { scale: 1, dy: 0, lift: 0 } : C.slap(o.k);
    if (!sl) return;
    const w = o.w ?? 46;
    ctx.save();
    ctx.translate(o.x, o.y + sl.dy * 0.3);
    ctx.rotate(o.rot ?? 0);
    ctx.scale(sl.scale, sl.scale);
    ctx.fillStyle = 'rgba(30,20,10,0.35)';
    ctx.fillRect(-w / 2 + 2, 2, w, 5);
    ctx.fillStyle = '#8E9399';
    ctx.fillRect(-w / 2, -2.5, w, 5);
    ctx.fillStyle = '#DDE1E5';
    ctx.fillRect(-w / 2 + 2, -2, w - 4, 1.6);
    ctx.fillStyle = '#5C6166';
    ctx.fillRect(-w / 2, -3, 3, 6); ctx.fillRect(w / 2 - 3, -3, 3, 6);
    ctx.restore();
  };

  // ───────────── 手写涂鸦与贴纸字母 ─────────────
  function starPath(g, x, y, R, r, n = 5) {
    g.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i / (n * 2)) * TAU, rr = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath();
  }
  C.starPath = starPath;

  /** 常用涂鸦的点列：arrow 箭头、underline 下划线、loop 圈、heart 心、star 星、zigzag 折线、spiral 螺旋。 */
  C.doodle = function (kind, x, y, s, seed = 1) {
    const r = wk.rng(seed), j = () => (r() - 0.5) * s * 0.06;
    const P = [];
    if (kind === 'underline') { for (let i = 0; i <= 12; i++) P.push([x + (i / 12) * s, y + Math.sin(i * 0.9) * s * 0.02 + j()]); }
    else if (kind === 'zigzag') { for (let i = 0; i <= 8; i++) P.push([x + (i / 8) * s, y + (i % 2 ? -1 : 1) * s * 0.06 + j()]); }
    else if (kind === 'loop') { for (let i = 0; i <= 40; i++) { const a = (i / 36) * TAU - 0.4; P.push([x + Math.cos(a) * s * 0.5 * (1 + i * 0.002) + j() * 0.3, y + Math.sin(a) * s * 0.32 + j() * 0.3]); } }
    else if (kind === 'heart') { for (let i = 0; i <= 40; i++) { const a = (i / 40) * TAU; P.push([x + s * 0.03 * 16 * Math.pow(Math.sin(a), 3), y - s * 0.03 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))]); } }
    else if (kind === 'star') { for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5; P.push([x + Math.cos(a) * s * 0.5 + j() * 0.4, y + Math.sin(a) * s * 0.5 + j() * 0.4]); } }
    else if (kind === 'spiral') { for (let i = 0; i <= 50; i++) { const a = i * 0.32, rr = s * 0.04 + i * s * 0.009; P.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } }
    return P;
  };
  /** 箭头：从 a 弯到 b（控制点 c），末端两笔箭头。返回两段点列。 */
  C.arrow = function (a, b, c, head = 26) {
    const P = [];
    for (let i = 0; i <= 24; i++) { const u = i / 24, v = 1 - u; P.push([v * v * a[0] + 2 * v * u * c[0] + u * u * b[0], v * v * a[1] + 2 * v * u * c[1] + u * u * b[1]]); }
    const [px, py] = P[P.length - 3], ang = Math.atan2(b[1] - py, b[0] - px);
    return [P, [[b[0] + Math.cos(ang + 2.6) * head, b[1] + Math.sin(ang + 2.6) * head], b, [b[0] + Math.cos(ang - 2.6) * head, b[1] + Math.sin(ang - 2.6) * head]]];
  };

  /**
   * 马克笔涂鸦：沿点列按 k 0..1 画出（一笔一笔），线宽带一点起伏。
   * @param {{pts:number[][], k:number, color?:string, width?:number}} o
   */
  C.scribble = function (ctx, o) {
    const P = o.pts, k = wk.clamp(o.k);
    if (k <= 0 || P.length < 2) return;
    let L = 0;
    const seg = [];
    for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(d); L += d; }
    ctx.save();
    ctx.strokeStyle = o.color || K.black;
    ctx.lineWidth = o.width ?? 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(P[0][0], P[0][1]);
    let acc = 0;
    for (let i = 1; i < P.length; i++) {
      const target = L * k;
      if (acc + seg[i - 1] >= target) { const f = (target - acc) / seg[i - 1]; ctx.lineTo(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * f, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * f); break; }
      ctx.lineTo(P[i][0], P[i][1]);
      acc += seg[i - 1];
    }
    ctx.stroke();
    ctx.restore();
  };

  /** 手写字：龙藏体，按 k 逐字写出（每个字写出时有一点点放大回落）。 */
  C.hand = function (ctx, text, o) {
    const chars = [...text], k = (o.k ?? 1) * chars.length;
    if (k <= 0) return;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.rot ?? 0);
    ctx.font = wk.font('Long Cang', Math.round(o.size), '');
    ctx.fillStyle = o.color || K.black;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const total = ctx.measureText(text).width;
    let x = o.align === 'center' ? -total / 2 : 0;
    chars.forEach((ch, i) => {
      const w = ctx.measureText(ch).width, p = wk.clamp(k - i);
      if (p > 0) {
        ctx.save();
        ctx.translate(x + w / 2, Math.sin(i * 1.7) * o.size * 0.04);
        ctx.rotate(Math.sin(i * 2.3) * 0.05);
        const sc = p < 1 ? 1.15 - 0.15 * p : 1;
        ctx.scale(sc, sc);
        ctx.globalAlpha *= Math.min(1, p * 2);
        ctx.fillText(ch, -w / 2, 0);
        ctx.restore();
      }
      x += w;
    });
    ctx.restore();
  };

  /**
   * 贴纸字母：每个字剪在一小块不同的纸上（颜色、材质、字体各不相同），一个个「啪」地贴上。
   * @param {{id:string, x:number, y:number, size:number, k:(i:number)=>number, t?:number, styles?:object[]}} o styles[i] = { material, color, ink, font, rot }
   */
  C.letters = function (ctx, text, o) {
    const chars = [...text], fonts = ['Noto Sans SC', 'ZCOOL XiaoWei', 'Ma Shan Zheng'];
    let x = o.x;
    const sz = o.size;
    chars.forEach((ch, i) => {
      const st = (o.styles && o.styles[i]) || {}, r = wk.rng(hashStr(o.id + i));
      const w = sz * (st.wf ?? 1.02 + r() * 0.15), h = sz * (1.08 + r() * 0.1);
      const fam = st.font || fonts[i % fonts.length];
      C.piece(ctx, {
        id: `${o.id}-${i}`, x: x + w / 2, y: o.y + (r() - 0.5) * sz * 0.12, w, h, rot: st.rot ?? (r() - 0.5) * 0.22,
        material: st.material || 'card', color: st.color, edges: st.edges || 'cccc', k: o.k(i), t: o.t,
        draw: (g, pw, ph) => {
          g.font = wk.font(fam, Math.round(sz * 0.8), fam === 'Noto Sans SC' ? '900' : '');
          g.fillStyle = st.ink || K.black;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(ch, pw / 2, ph / 2 + sz * 0.04);
        },
      });
      x += w * 0.92;
    });
  };

  // ───────────── 底 ─────────────
  /** 桌面：深色木纹般的暖灰（缓存），铺满画面外延。 */
  C.table = function (ctx, o = {}) {
    const W = o.W ?? 1920, H = o.H ?? 1080, pad = 500;
    const img = tex('table', W + pad * 2, H + pad * 2, (g, w, h) => {
      paperBase(g, w, h, K.table, 31, { mottle: 0.05, fibers: 0, grain: 0.06 });
      const r = wk.rng(32);
      for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(0,0,0,${r() * 0.06})`; g.fillRect(0, y, w, 1 + r() * 2); }
    }, C.base);
    ctx.drawImage(img, -pad, -pad, W + pad * 2, H + pad * 2);
  };

  /** 一页牛皮纸底（剪刀剪的边，带投影）。 */
  C.page = function (ctx, o) {
    C.piece(ctx, { id: 'page', x: o.x + o.w / 2, y: o.y + o.h / 2, w: o.w, h: o.h, rot: o.rot ?? 0, material: 'kraft', edges: 'cccc', shadow: 1.6, boil: 0, res: o.res ?? C.base });
  };

  /** 取景：以 (cx, cy) 为中心放大 zoom 倍后执行 draw()。 */
  C.view = function (ctx, s, v, draw) {
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
    draw();
    ctx.restore();
  };
})();
