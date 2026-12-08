/* ASCII 代码雨 · 风格积木 —— 挂在 wk.rain 下。依赖 wk.c2d、wk.post（film-post）。
 * 黑底上满屏下落的字符流：等宽网格里每一列有自己的速度与长度，列首最亮（近白），往上渐暗成深绿后消失；
 * 字符每隔几帧换一个（种子 = 列号 + 行号 + 帧号，可任意跳帧）；字符流经过一张隐藏的形状图时，
 * 那些格子被「点亮」并留住，图形就从雨里浮现出来。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const R = (wk.rain = {});

  /** 色板（STYLE.md「2. 色彩」） */
  R.palette = { bg: '#020805', haze: '#0B2A16', deep: '#0A3A1C', green: '#2EE06E', mint: '#B4FFD2', head: '#EEFFF3' };
  const P = R.palette;

  /** 字符集：数字、拉丁字母、数学符号、少量汉字部件（不用片假名）。 */
  R.glyphs = [...'0123456789ABCDEFHKLMNPRSTUVXZ+-×÷=<>∑∫√π∞≠≈Δλ#%&*口日木山工十丁人土王田中'];
  const G = R.glyphs;
  const CJK = /[\u4e00-\u9fff]/;

  /** 整数哈希 → [0,1)。所有「随机」都从这里来，保证同一帧同一结果。 */
  function hash(a, b, c) {
    let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul((b | 0) + 0x632be5ab, 0x165667b1) ^ Math.imul((c | 0) + 0x5bd1e995, 0x9e3779b1);
    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  R.hash = hash;

  /**
   * 字符网格：按字号 size（1080p 像素，未乘 u）算格宽、格高与行列数，网格水平居中、铺满画面。
   * @returns {{size:number, cw:number, ch:number, cols:number, rows:number, x0:number, y0:number}}
   */
  R.grid = function (s, size = 22) {
    const px = size * s.u, cw = px * 0.8, ch = px * 1.1;
    const cols = Math.ceil(s.W / cw) + 1, rows = Math.ceil(s.H / ch) + 1;
    return { size: px, cw, ch, cols, rows, x0: (s.W - cols * cw) / 2, y0: (s.H - rows * ch) / 2 };
  };
  /** 第 c 列中心 x、第 r 行中心 y（未取景的画面坐标）。 */
  R.cellX = (g, c) => g.x0 + (c + 0.5) * g.cw;
  R.cellY = (g, r) => g.y0 + (r + 0.5) * g.ch;

  // 字形图集：同一字符集按颜色与分辨率各画一张（缓存），每格用 drawImage 取一块
  function atlas(color, gs) {
    const tw = Math.ceil(gs * 0.82), th = Math.ceil(gs * 1.12), per = 16;
    const img = C.cached(`rain-atlas:${color}:${gs}`, per * tw, Math.ceil(G.length / per) * th, (g) => {
      g.fillStyle = color;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      G.forEach((ch, i) => {
        g.font = CJK.test(ch) ? wk.font('Noto Sans SC', Math.round(gs * 0.74), '500') : wk.font('JetBrains Mono', Math.round(gs * 0.92), '600');
        g.fillText(ch, (i % per + 0.5) * tw, (Math.floor(i / per) + 0.54) * th);
      });
    });
    return { img, tw, th, per, gs };
  }

  // 每一列的字符流参数（只依赖种子与网格），缓存
  const streamCache = new Map();
  function streams(g, seed) {
    const key = `${seed}:${g.cols}x${g.rows}`;
    if (streamCache.has(key)) return streamCache.get(key);
    const cols = [];
    for (let c = 0; c < g.cols; c++) {
      const r = wk.rng((seed * 7919 + c * 104729) >>> 0);
      const n = r() < 0.45 ? 3 : 2, list = [];
      for (let j = 0; j < n; j++) {
        const L = r.range(7, 26), cycle = g.rows + L + r.range(6, 46);
        list.push({ v: r.range(6, 17), L, cycle, phase: r.range(0, cycle) });
      }
      cols.push({ mul: r.range(0.55, 1), list });
    }
    streamCache.set(key, cols);
    return cols;
  }

  /**
   * 隐藏的形状图：在画面坐标里用 draw(g2d) 画白色形状（钥匙、树、文字……），按格取样成 0..1 的覆盖率，
   * 同时算出轮廓 edge（覆盖格中邻格较空的那些）。结果按 key 缓存。
   * @param {{W:number,H:number,u:number}} s
   * @param {object} g R.grid 的返回值
   * @param {string} key
   * @param {(g2d:CanvasRenderingContext2D)=>void} draw
   * @returns {{cols:number, rows:number, m:Float32Array, edge:Float32Array, cells:number[]}}
   */
  const maskCache = new Map();
  R.mask = function (s, g, key, draw) {
    const id = `${key}:${g.cols}x${g.rows}:${s.W}x${s.H}`;
    if (maskCache.has(id)) return maskCache.get(id);
    const k = 4, w = g.cols * k, h = g.rows * k;
    const { ctx: x } = C.offscreen(w, h);
    x.fillStyle = '#000';
    x.fillRect(0, 0, w, h);
    x.setTransform(k / g.cw, 0, 0, k / g.ch, (-g.x0 * k) / g.cw, (-g.y0 * k) / g.ch);
    x.fillStyle = '#fff';
    x.strokeStyle = '#fff';
    draw(x);
    const d = x.getImageData(0, 0, w, h).data;
    const m = new Float32Array(g.cols * g.rows), edge = new Float32Array(g.cols * g.rows), cells = [];
    for (let r = 0; r < g.rows; r++)
      for (let c = 0; c < g.cols; c++) {
        let sum = 0;
        for (let yy = 0; yy < k; yy++) for (let xx = 0; xx < k; xx++) sum += d[((r * k + yy) * w + c * k + xx) * 4];
        m[r * g.cols + c] = sum / (k * k * 255);
      }
    for (let r = 0; r < g.rows; r++)
      for (let c = 0; c < g.cols; c++) {
        const i = r * g.cols + c;
        if (m[i] < 0.25) continue;
        const at = (cc, rr) => (cc < 0 || rr < 0 || cc >= g.cols || rr >= g.rows ? 0 : m[rr * g.cols + cc]);
        edge[i] = wk.clamp(m[i] - Math.min(at(c - 1, r), at(c + 1, r), at(c, r - 1), at(c, r + 1)));
        cells.push(i);
      }
    const out = { cols: g.cols, rows: g.rows, m, edge, cells };
    maskCache.set(id, out);
    return out;
  };

  // 某格在 from 之后第一次被字符流的列首扫过的时刻（解析求解，无需逐帧累积）
  function firstPass(col, r, from) {
    let best = Infinity;
    for (const st of col.list) {
      const n = Math.ceil((st.phase + st.v * from - r) / st.cycle);
      best = Math.min(best, (r + n * st.cycle - st.phase) / st.v);
    }
    return best;
  }
  const passCache = new Map();
  function passTimes(g, cols, mask, seed, from, within) {
    const key = `${seed}:${from}:${within}:${mask.cells.length}:${mask.cols}`;
    if (passCache.has(key)) return passCache.get(key);
    const tp = new Float32Array(mask.m.length).fill(Infinity);
    for (const i of mask.cells) {
      const c = i % g.cols, r = Math.floor(i / g.cols);
      tp[i] = Math.min(firstPass(cols[c], r, from), from + within * (0.55 + 0.45 * hash(c, r, 91)));
    }
    passCache.set(key, tp);
    return tp;
  }

  /**
   * 字符雨（一层）。画在当前画布上，取景 view 在积木内部换算（只画可见的格子）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {object} o
   * @param {number} o.gt 全片时间（秒）：雨跨镜头连续
   * @param {{cx:number, cy:number, zoom:number}} [o.view] 取景中心与倍数，默认全景
   * @param {number} [o.size=22] 字号（1080p 像素）
   * @param {number} [o.seed=1]
   * @param {number} [o.density=1] 0..1 有多少字符流在下落（只在一条流回到顶端时才开关，不会半空出现）
   * @param {number} [o.alpha=1] 整层亮度
   * @param {number} [o.speed=1] 下落速度倍数（远层取 0.6）
   * @param {object|object[]} [o.shape] 一个或几个 { mask, from, within?, out?, outLen?, gain? }
   *   形状浮现：from 起字符流扫过形状格时点亮；within 秒内没被扫到的格子也会亮起；out 起图形散开、
   *   字符向下滑落消失，outLen 为散开时长
   * @param {{col:number, row0:number, v:number, t0:number, L?:number, block:number, free:number}} [o.hero]
 *   特写用：指定一列加一条慢速字符流（t0 时列首在 row0 行，每秒 v 行）；block–free 之间这一列不出现别的字符流
 * @param {{col:number, k:number}} [o.focus] 聚焦某一列：k 0..1，其他列压暗到 40%
   */
  R.field = function (ctx, s, o) {
    const g = R.grid(s, o.size ?? 22), seed = o.seed ?? 1, cols = streams(g, seed);
    const v = o.view || { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, z = v.zoom;
    const gt = o.gt, fr = Math.floor(gt * 30 + 1e-6), dens = o.density ?? 1, A = o.alpha ?? 1, spd = o.speed ?? 1;
    const need = g.size * z;
    const gs = Math.round(g.size * (z > 2.2 ? 4 : z > 1.2 ? 2 : 1));
    const AG = atlas(P.green, gs), AW = atlas(P.head, gs), AM = atlas(P.mint, gs);
    const sc = need / gs, dw = AG.tw * sc, dh = AG.th * sc, cwz = g.cw * z + 0.5, chz = g.ch * z + 0.5;
    const X = (x) => (x - v.cx) * z + s.W / 2, Y = (y) => (y - v.cy) * z + s.H / 2;
    const c0 = Math.max(0, Math.floor((v.cx - s.W / 2 / z - g.x0) / g.cw) - 1), c1 = Math.min(g.cols - 1, Math.ceil((v.cx + s.W / 2 / z - g.x0) / g.cw) + 1);
    const r0 = Math.max(0, Math.floor((v.cy - s.H / 2 / z - g.y0) / g.ch) - 1), r1 = Math.min(g.rows - 1, Math.ceil((v.cy + s.H / 2 / z - g.y0) / g.ch) + 1);
    const shapes = (Array.isArray(o.shape) ? o.shape : o.shape ? [o.shape] : []).map((sh) => ({
      mask: sh.mask,
      tp: passTimes(g, cols, sh.mask, seed, sh.from, sh.within ?? 2),
      outK: sh.out != null ? wk.clamp((gt - sh.out) / (sh.outLen ?? 1.2)) : 0,
      gain: sh.gain ?? 1,
    })).filter((sh) => sh.outK < 1 && sh.gain > 0);
    const holding = shapes.filter((sh) => sh.outK === 0), falling = shapes.filter((sh) => sh.outK > 0);
    const glyph = (A_, gi, x, y, a) => {
      if (a <= 0.01) return;
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(A_.img, (gi % A_.per) * A_.tw, Math.floor(gi / A_.per) * A_.th, A_.tw, A_.th, x - dw / 2, y - dh / 2, dw, dh);
    };
    const pick = (c, r, slow) => {
      const hc = hash(c, r, seed);
      const per = (hc < 0.3 ? 40 : 3 + Math.floor(hc * 11)) * slow;
      return Math.floor(hash(c, r, Math.floor((fr + hc * 97) / per) + seed * 31) * G.length) % G.length;
    };
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const hero = o.hero, fo = o.focus && o.focus.k > 0 ? o.focus : null;
    for (let c = c0; c <= c1; c++) {
      const col = cols[c], x = X(R.cellX(g, c));
      // 本列各字符流的列首位置（行，连续值）
      const heads = [];
      const isHero = hero && hero.col === c;
      // 聚焦：特写时把其他列压暗，只留主角那一列全亮
      const Ac = fo ? (fo.col === c ? Math.max(A, fo.k) : A * (1 - 0.6 * fo.k)) : A;
      if (isHero) heads.push({ hr: hero.row0 + hero.v * (gt - hero.t0), L: hero.L ?? 14, mul: 1 });
      col.list.forEach((st, j) => {
        const vv = st.v * spd, pos = st.phase + vv * gt, n = Math.floor(pos / st.cycle);
        if (hash(c, j * 131 + seed, n) >= dens) return;
        // 特写列：其他字符流只在 block 之前落完、或 free 之后才起头的那几轮出现
        if (isHero && !((n * st.cycle + g.rows + st.L - st.phase) / vv <= hero.block || (n * st.cycle - st.phase) / vv >= hero.free)) return;
        heads.push({ hr: pos - n * st.cycle, L: st.L, mul: col.mul });
      });
      for (let r = r0; r <= r1; r++) {
        let b = 0, w = 0;
        for (const h of heads) {
          const d = h.hr - r;
          if (d < 0 || d >= h.L) continue;
          b = Math.max(b, Math.pow(1 - d / h.L, 1.5) * h.mul);
          if (d < 1) w = Math.max(w, 1);
          else if (d < 2) w = Math.max(w, 0.3);
        }
        let m = 0;
        const i = r * g.cols + c;
        for (const sh of holding) {
          const M = sh.mask;
          if (M.m[i] > 0.25 && gt >= sh.tp[i]) m = Math.max(m, sh.gain * wk.clamp((gt - sh.tp[i]) / 0.3) * (0.5 + 0.5 * M.m[i] + 0.6 * M.edge[i]));
        }
        if (b * Ac <= 0.01 && m <= 0.01) continue;
        const y = Y(R.cellY(g, r)), gi = pick(c, r, m > 0 && w === 0 ? 3 : w > 0.5 ? 0.5 : 1);
        // 图形的格子垫一层极淡的薄荷色，形体成块、远看也读得出
        if (m > 0) { ctx.globalAlpha = Math.min(1, m) * 0.13; ctx.fillStyle = P.mint; ctx.fillRect(x - cwz / 2, y - chz / 2, cwz, chz); }
        glyph(AG, gi, x, y, Math.max(b * Ac, m * 0.85));
        if (m > 0) glyph(AM, gi, x, y, m * 0.9);
        if (w > 0) glyph(AW, gi, x, y, w * Ac);
      }
    }
    // 散开：图形的格子按列向下滑落、逐渐熄灭
    for (const { mask, outK, gain: shGain } of falling) {
      for (const i of mask.cells) {
        const c = i % g.cols, r = Math.floor(i / g.cols), hc = hash(c, 0, 77);
        const k = wk.clamp((outK - hc * 0.35) / 0.65);
        if (k >= 1) continue;
        const drop = Math.pow(k, 1.6) * (6 + 26 * hc);
        const a = shGain * (1 - k) * (0.5 + 0.5 * mask.m[i] + 0.6 * mask.edge[i]);
        const y = Y(R.cellY(g, r + drop)), x = X(R.cellX(g, c));
        if (x < -dw || x > s.W + dw || y < -dh || y > s.H + dh) continue;
        const gi = pick(c, r + Math.floor(drop), 0.7);
        glyph(AG, gi, x, y, a);
        glyph(AM, gi, x, y, a * 0.8 * (1 - k));
      }
    }
    ctx.restore();
  };

  /** 底色（缓存）：近黑，中心一团极淡的绿色雾光。每帧第一句。 */
  R.backdrop = function (ctx, s) {
    const img = C.cached(`rain-bg:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.bg;
      g.fillRect(0, 0, w, h);
      const gr = g.createRadialGradient(w / 2, h * 0.55, 0, w / 2, h * 0.55, Math.max(w, h) * 0.6);
      gr.addColorStop(0, C.rgba(P.haze, 0.55));
      gr.addColorStop(1, C.rgba(P.haze, 0));
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };

  // 发光：把画面缩到 1/4 模糊后以 lighter 叠回（缓冲区每帧整幅重画，不跨帧累积）
  let glowBuf = null;
  /** 代码雨后期：字符发光、暗角、极轻颗粒。 */
  R.finish = function (ctx, s, o = {}) {
    const gw = Math.max(2, Math.round(s.W / 4)), gh = Math.max(2, Math.round(s.H / 4));
    if (!glowBuf || glowBuf.canvas.width !== gw || glowBuf.canvas.height !== gh) glowBuf = C.offscreen(gw, gh);
    const b = glowBuf.ctx;
    b.globalCompositeOperation = 'copy';
    b.filter = `blur(${Math.max(1, 2.5 * s.u)}px)`;
    b.drawImage(ctx.canvas, 0, 0, gw, gh);
    b.filter = 'none';
    b.globalCompositeOperation = 'source-over';
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = o.glow ?? 0.7;
    ctx.drawImage(glowBuf.canvas, 0, 0, s.W, s.H);
    ctx.restore();
    wk.post.vignette(ctx, s, { amount: 0.6, inner: 0.35 });
    wk.post.grain(ctx, s, { amount: 0.05, size: 1.2 });
  };
})();
