/* pixel 工具包 —— 挂在 wk.px 下。依赖 wk.c2d（canvas2d）。
 * 像素画的做法：先在一张低分辨率画布（如 320×180）上画，所有坐标取整；可把整张缓冲限色到调色板
 * （可选有序抖动）；最后用最近邻整数倍放大到成片尺寸。另带 5×7 点阵字、精灵图（字符画）与 Bresenham 线。
 * 规则：随机性只来自 seed；所有函数是 t 的纯函数。坐标单位是"像素格"（低分辨率坐标）。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const px = (wk.px = {});

  const bufs = {};
  /**
   * 取一张低分辨率缓冲（按尺寸与 key 复用），清成 bg（不给 bg 则透明）。
   * 需要同尺寸的第二张（如屏幕层的对话框、界面）时传不同的 key。
   * @param {number} w @param {number} h @param {string} [bg] @param {string} [key]
   * @returns {{canvas:HTMLCanvasElement, ctx:CanvasRenderingContext2D, w:number, h:number}}
   */
  px.buffer = function (w, h, bg, key = '') {
    const k = `${w}x${h}:${key}`;
    if (!bufs[k]) bufs[k] = C.offscreen(w, h);
    const b = bufs[k], g = b.ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.imageSmoothingEnabled = false;
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, w, h); } else g.clearRect(0, 0, w, h);
    return { canvas: b.canvas, ctx: g, w, h };
  };

  /**
   * 把缓冲最近邻放大到成片画布：整数倍优先，居中，空余处填 bg。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {{canvas:HTMLCanvasElement, w:number, h:number}} buf
   * @param {{bg?:string, integer?:boolean, view?:{cx:number, cy:number, zoom:number}, overlay?:boolean}} [o] view 以缓冲坐标为中心放大（推拉），放大后仍是硬像素；overlay 为 true 时不填底色（叠加屏幕层）
   */
  px.present = function (ctx, s, buf, o = {}) {
    let k = Math.min(s.W / buf.w, s.H / buf.h);
    if (o.integer !== false && k >= 1) k = Math.max(1, Math.floor(k + 1e-6));
    if (o.integer === false) k = Math.min(s.W / buf.w, s.H / buf.h);
    const z = o.view ? o.view.zoom : 1;
    const cx = o.view ? o.view.cx : buf.w / 2, cy = o.view ? o.view.cy : buf.h / 2;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!o.overlay) { ctx.fillStyle = o.bg || '#000'; ctx.fillRect(0, 0, s.W, s.H); }
    ctx.imageSmoothingEnabled = false;
    const sc = k * z;
    ctx.drawImage(buf.canvas, Math.round(s.W / 2 - cx * sc), Math.round(s.H / 2 - cy * sc), Math.round(buf.w * sc), Math.round(buf.h * sc));
    ctx.restore();
  };

  /** #rrggbb → [r, g, b]。 */
  px.rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);

  /**
   * 限色：把缓冲里每个像素换成调色板里最近的颜色；dither > 0 时先加 4×4 有序抖动（Bayer）。
   * 透明像素保持透明。缓冲很小，逐像素处理代价低。
   * @param {{ctx:CanvasRenderingContext2D, w:number, h:number}} buf
   * @param {string[]} palette
   * @param {{dither?:number}} [o] dither 抖动强度（0..1，约等于调色板相邻色差的比例）
   */
  px.quantize = function (buf, palette, o = {}) {
    const pal = palette.map(px.rgb), d = (o.dither ?? 0) * 64;
    const img = buf.ctx.getImageData(0, 0, buf.w, buf.h), a = img.data;
    for (let y = 0; y < buf.h; y++) for (let x = 0; x < buf.w; x++) {
      const i = (y * buf.w + x) * 4;
      if (a[i + 3] < 8) continue;
      const b = d ? BAYER[(y & 3) * 4 + (x & 3)] * d : 0;
      const r = a[i] + b, g = a[i + 1] + b, bl = a[i + 2] + b;
      let best = 0, bd = Infinity;
      for (let k = 0; k < pal.length; k++) { const p = pal[k], dd = (p[0] - r) ** 2 * 0.3 + (p[1] - g) ** 2 * 0.59 + (p[2] - bl) ** 2 * 0.11; if (dd < bd) { bd = dd; best = k; } }
      a[i] = pal[best][0]; a[i + 1] = pal[best][1]; a[i + 2] = pal[best][2]; a[i + 3] = 255;
    }
    buf.ctx.putImageData(img, 0, 0);
  };

  /**
   * 1-bit 抖动：按亮度与 Bayer 阈值把每个像素变成 dark / light 两色之一。
   * @param {{ctx:CanvasRenderingContext2D, w:number, h:number}} buf
   * @param {{dark?:string, light?:string, bias?:number}} [o] bias 整体亮度偏移（-0.5..0.5）
   */
  px.onebit = function (buf, o = {}) {
    const D = px.rgb(o.dark || '#111111'), Lt = px.rgb(o.light || '#EEEEEE'), bias = o.bias ?? 0;
    const img = buf.ctx.getImageData(0, 0, buf.w, buf.h), a = img.data;
    for (let y = 0; y < buf.h; y++) for (let x = 0; x < buf.w; x++) {
      const i = (y * buf.w + x) * 4;
      const l = (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11) / 255 + bias;
      const c = l > 0.5 + BAYER[(y & 3) * 4 + (x & 3)] ? Lt : D;
      a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = 255;
    }
    buf.ctx.putImageData(img, 0, 0);
  };

  /** 实心矩形（坐标取整）。 */
  px.rect = function (g, x, y, w, h, color) {
    g.fillStyle = color;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  /** Bresenham 直线（一格宽，无抗锯齿）。 */
  px.line = function (g, x0, y0, x1, y1, color) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    g.fillStyle = color;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (let n = 0; n < 4096; n++) {
      g.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  };

  /** 实心圆（按格判断，无抗锯齿）。 */
  px.disc = function (g, cx, cy, r, color) {
    g.fillStyle = color;
    const R = Math.round(r);
    for (let y = -R; y <= R; y++) {
      const w = Math.floor(Math.sqrt(Math.max(0, r * r - y * y)) + 0.5);
      if (w > 0) g.fillRect(Math.round(cx) - w, Math.round(cy) + y, w * 2, 1);
    }
  };

  /**
   * 精灵图：用字符画写的小图，每个字符对应 colors 里的一种颜色（'.' 或空格为透明）。
   * @param {CanvasRenderingContext2D} g
   * @param {string[]} rows 例如 ['..aa..', '.abba.']
   * @param {Record<string,string>} colors 例如 { a: '#000', b: '#f00' }
   * @param {number} x @param {number} y 左上角
   * @param {{flip?:boolean, scale?:number}} [o]
   */
  px.sprite = function (g, rows, colors, x, y, o = {}) {
    const sc = o.scale ?? 1, w = rows[0].length;
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < w; i++) {
      const ch = rows[j][o.flip ? w - 1 - i : i];
      if (ch === '.' || ch === ' ' || !colors[ch]) continue;
      g.fillStyle = colors[ch];
      g.fillRect(x + i * sc, y + j * sc, sc, sc);
    }
  };

  // 5×7 点阵字（大写字母、数字、常用符号）。每字 7 行、每行 5 位。
  const F = {
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'], D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
    E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'], F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
    G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'], H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
    I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'], J: ['00111', '00010', '00010', '00010', '00010', '10010', '01100'],
    K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
    M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'], N: ['10001', '10001', '11001', '10101', '10011', '10001', '10001'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'], P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
    Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'], R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
    S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
    U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'], V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    W: ['10001', '10001', '10001', '10101', '10101', '10101', '01010'], X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
    Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'], Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
    0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'], 1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'], 3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'], 5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'], 7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'], 9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'], '.': ['00000', '00000', '00000', '00000', '00000', '01100', '01100'],
    ':': ['00000', '01100', '01100', '00000', '01100', '01100', '00000'], '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'],
    '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'], '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
    '+': ['00000', '00100', '00100', '11111', '00100', '00100', '00000'], '/': ['00001', '00010', '00010', '00100', '01000', '01000', '10000'],
    '>': ['01000', '00100', '00010', '00001', '00010', '00100', '01000'], '<': ['00010', '00100', '01000', '10000', '01000', '00100', '00010'],
    x: ['00000', '00000', '10001', '01010', '00100', '01010', '10001'], '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
    '©': ['01110', '10001', '10111', '10101', '10111', '10001', '01110'], '♥': ['00000', '01010', '11111', '11111', '01110', '00100', '00000'],
    '★': ['00100', '00100', '11111', '01110', '01110', '11011', '10001'],
  };

  /**
   * 点阵字：5×7 像素字（每字占 6 格宽），只支持大写字母、数字与常用符号；其他字符跳过。
   * @param {CanvasRenderingContext2D} g
   * @param {string} text
   * @param {number} x @param {number} y 左上角
   * @param {{color:string, scale?:number, shadow?:string, align?:'left'|'center'|'right', count?:number}} o count 只画前几个字（逐字出现）
   * @returns {number} 文字宽度（格）
   */
  px.text = function (g, text, x, y, o) {
    const sc = o.scale ?? 1, chars = [...String(text).toUpperCase()], w = chars.length * 6 * sc - sc;
    let cx = Math.round(o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x);
    const cy = Math.round(y), n = Math.min(chars.length, o.count ?? chars.length);
    for (let k = 0; k < n; k++) {
      const glyph = F[chars[k]] || F[chars[k].toLowerCase()];
      if (glyph) for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) if (glyph[j][i] === '1') {
        if (o.shadow) { g.fillStyle = o.shadow; g.fillRect(cx + i * sc + sc, cy + j * sc + sc, sc, sc); }
        g.fillStyle = o.color;
        g.fillRect(cx + i * sc, cy + j * sc, sc, sc);
      }
      cx += 6 * sc;
    }
    return w;
  };

  /**
   * 中文像素字：在缓冲上用小字号画中文，再按阈值把半透明边缘变成硬边（像素字体的近似）。
   * 画在一张临时小画布上，避免影响缓冲里已有内容。
   * @param {CanvasRenderingContext2D} g
   * @param {string} text
   * @param {number} x @param {number} y 左上角
   * @param {{size:number, color:string, family?:string, align?:'left'|'center'|'right', shadow?:string, count?:number}} o
   */
  px.cjk = function (g, text, x, y, o) {
    const chars = [...text].slice(0, o.count ?? text.length).join('');
    if (!chars) return 0;
    const size = Math.round(o.size), fam = o.family || 'Noto Sans SC';
    const tmp = C.offscreen(1, 1).ctx;
    tmp.font = wk.font(fam, size, '700');
    const full = Math.ceil(tmp.measureText(text).width) + 2, wNow = Math.ceil(tmp.measureText(chars).width) + 2, h = Math.ceil(size * 1.3);
    const t = C.cached(`px-cjk:${chars}:${size}:${o.color}:${fam}`, wNow, h, (c, w2, h2) => {
      c.font = wk.font(fam, size, '700');
      c.textBaseline = 'top';
      c.fillStyle = o.color;
      c.fillText(chars, 1, Math.round(size * 0.1));
      const img = c.getImageData(0, 0, w2, h2), a = img.data;
      for (let i = 3; i < a.length; i += 4) a[i] = a[i] > 110 ? 255 : 0;
      c.putImageData(img, 0, 0);
    });
    const left = Math.round(o.align === 'center' ? x - full / 2 : o.align === 'right' ? x - full : x);
    if (o.shadow) {
      const s2 = C.cached(`px-cjk-sh:${chars}:${size}:${o.shadow}:${fam}`, wNow, h, (c) => { c.drawImage(t, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = o.shadow; c.fillRect(0, 0, wNow, h); });
      g.drawImage(s2, left + 1, Math.round(y) + 1);
    }
    g.drawImage(t, left, Math.round(y));
    return full;
  };

  /**
   * 对话框：像素边框的矩形框（双线边、圆角一格），内底色。
   * @param {CanvasRenderingContext2D} g
   * @param {number} x @param {number} y @param {number} w @param {number} h
   * @param {{bg:string, border:string, inner?:string}} o
   */
  px.box = function (g, x, y, w, h, o) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    g.fillStyle = o.border;
    g.fillRect(x + 1, y, w - 2, h);
    g.fillRect(x, y + 1, w, h - 2);
    g.fillStyle = o.inner || o.bg;
    g.fillRect(x + 1, y + 1, w - 2, h - 2);
    g.fillStyle = o.bg;
    g.fillRect(x + 2, y + 2, w - 4, h - 4);
  };

  /**
   * 帧动画选帧：按每秒 fps 帧在 frames 里循环选一帧。
   * @param {any[]} frames @param {number} t 时间（秒） @param {number} [fps=8]
   */
  px.frame = (frames, t, fps = 8) => frames[Math.floor(Math.max(0, t) * fps) % frames.length];
})();
