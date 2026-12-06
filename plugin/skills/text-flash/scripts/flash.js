/* 文字闪切 · 风格积木 —— 挂在 wk.flash 下。只用 Canvas 2D。
 * 整屏大字按节拍一词一屏地切换：字不运动、不渐变，只在拍点上整屏换成下一张「字卡」。
 * 黑、白加一个高亮色；重音词撑满，次要词缩小靠边；配粗线框、下划线、划线、箭头、格子等极简图形。
 * 一张字卡是一个普通对象（见 TECH.md），镜头里把一串字卡交给 wk.flash.play 按拍播放。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const F = (wk.flash = {});

  /** 色板（STYLE.md「2. 色彩」） */
  F.palette = { black: '#0B0B0C', white: '#F4F1EA', hi: '#C8FF2E' };
  const P = F.palette;
  const col = (c) => P[c] || c;
  const FAMILY = 'Noto Sans SC';

  /**
   * 拍点：全片时间 gt 落在第几拍（0 起，起拍之前为负）、进拍多久（秒）。
   * @param {number} gt 全片时间（s.gt） @param {number} bpm @param {number} [offset=0] 第 0 拍的时刻
   * @returns {{i:number, q:number, b:number}} b 为一拍的秒数
   */
  F.beat = function (gt, bpm, offset = 0) {
    const b = 60 / bpm, x = (gt - offset) / b + 1e-4, i = Math.floor(x);
    return { i, q: Math.max(0, (x - i - 1e-4) * b), b };
  };

  // 空心字：先描一圈粗边、再用底色填回字心。可变字体的笔画有重叠，直接 strokeText 会把重叠处的内线也描出来。
  const hollow = (ctx, text, x, y, ink, bg, lw) => { ctx.strokeStyle = ink; ctx.lineWidth = lw * 2; ctx.lineJoin = 'round'; ctx.strokeText(text, x, y); ctx.fillStyle = bg; ctx.fillText(text, x, y); };

  /** 字号档：字高占画面短边的比例。crop 出血裁切，其余都会按画面收进安全区。 */
  F.sizes = { crop: 1.3, full: 0.86, big: 0.5, mid: 0.3, small: 0.13, tiny: 0.055 };
  const ANCHOR = { c: [0.5, 0.5], l: [0.07, 0.5], r: [0.93, 0.5], t: [0.5, 0.11], b: [0.5, 0.87], tl: [0.07, 0.11], tr: [0.93, 0.11], bl: [0.07, 0.87], br: [0.93, 0.87] };

  /**
   * 一个词：只摆位置，不做任何运动。返回墨迹外框，供下划线、划线、线框对位。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {string} text
   * @param {{size?:string|number, at?:string|number[], ink?:string, bg?:string, outline?:boolean, invert?:boolean, rot?:number, vertical?:boolean, tracking?:number, maxW?:number, maxH?:number, weight?:string}} [o]
   *   size 取 F.sizes 的档名或短边比例；at 取九宫格锚点名（靠边对齐）或 [x, y] 比例（居中对齐）；
   *   outline 空心字（要给 bg：字心填回的底色，字卡会自动带上）；invert 反相字（压在黑白色块交界上时，一半黑一半白）；rot 静止的倾斜角（度）
   * @returns {{x:number, y:number, w:number, h:number, size:number}}
   */
  F.word = function (ctx, s, text, o = {}) {
    const base = Math.min(s.W, s.H), chars = [...text], crop = o.size === 'crop';
    let size = (typeof o.size === 'number' ? o.size : F.sizes[o.size || 'full']) * base;
    const vertical = o.vertical ?? (s.orientation === 'portrait' && chars.length > 1 && size >= 0.4 * base);
    const tr = o.tracking ?? 0.02;
    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = wk.font(FAMILY, 200, o.weight || '900');
    const ms = chars.map((ch) => ctx.measureText(ch));
    const asc = Math.max(...ms.map((m) => m.actualBoundingBoxAscent)) / 200, desc = Math.max(...ms.map((m) => m.actualBoundingBoxDescent)) / 200;
    const ws = ms.map((m) => m.width / 200), step = 1.04;
    const uw = vertical ? Math.max(...ws) : ws.reduce((a, b) => a + b, 0) + tr * (chars.length - 1);
    const uh = vertical ? (chars.length - 1) * step + asc + desc : asc + desc;
    if (!crop) size = Math.min(size, ((o.maxW ?? 0.9) * s.W) / uw, ((o.maxH ?? 0.88) * s.H) / uh);
    size = Math.round(size);
    const w = uw * size, h = uh * size;
    const named = typeof (o.at || 'c') === 'string', [ax, ay] = named ? ANCHOR[o.at || 'c'] : o.at;
    const x = named && ax < 0.34 ? ax * s.W : named && ax > 0.66 ? ax * s.W - w : ax * s.W - w / 2;
    const y = named && ay < 0.34 ? ay * s.H : named && ay > 0.66 ? ay * s.H - h : ay * s.H - h / 2;
    ctx.font = wk.font(FAMILY, size, o.weight || '900');
    if (o.rot) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate((o.rot * Math.PI) / 180); ctx.translate(-x - w / 2, -y - h / 2); }
    const ink = col(o.ink || 'black');
    if (o.invert) { ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = P.white; } else ctx.fillStyle = ink;
    const lw = Math.max(3 * s.u, size * 0.024);
    let cx = x;
    chars.forEach((ch, i) => {
      const px = vertical ? x + (w - ws[i] * size) / 2 : cx, py = y + asc * size + (vertical ? i * step * size : 0);
      if (o.outline) hollow(ctx, ch, px, py, ink, col(o.bg || 'white'), lw); else ctx.fillText(ch, px, py);
      cx += (ws[i] + tr) * size;
    });
    ctx.restore();
    return { x, y, w, h, size };
  };

  /**
   * 铺满：同一个词横向重复、排成几行铺满画面，第 on 行实心，其余空心。
   * @param {{rows?:number, on?:number, ink?:string, onInk?:string, bg?:string}} [o]
   */
  F.tile = function (ctx, s, text, o = {}) {
    const rows = o.rows ?? 4, rh = s.H / rows, size = Math.round(rh * 0.84), ink = col(o.ink || 'black');
    ctx.save();
    ctx.font = wk.font(FAMILY, size, '900');
    ctx.textBaseline = 'alphabetic';
    const m = ctx.measureText(text), w = m.width + size * 0.22, dy = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    const lw = Math.max(3 * s.u, size * 0.024), bg = col(o.bg || 'white');
    for (let r = 0; r < rows; r++) {
      const y = (r + 0.5) * rh + dy;
      for (let x = (r % 2 ? -0.5 : -0.12) * w; x < s.W; x += w) {
        if (r === (o.on ?? 1)) { ctx.fillStyle = col(o.onInk || o.ink || 'black'); ctx.fillText(text, x, y); } else hollow(ctx, text, x, y, ink, bg, lw);
      }
    }
    ctx.restore();
  };

  /**
   * 整句：几行词排在一屏。on = [行, 列] 是当前词：说过的词实心，当前词垫色块，没说到的词空心。
   * @param {string[][]} lines 每行是一组词 @param {{on?:number[], ink?:string, bg?:string}} [o]
   */
  F.rows = function (ctx, s, lines, o = {}) {
    const n = lines.length, gap = 0.55, units = Math.max(...lines.map((l) => l.reduce((a, w) => a + [...w].length, 0) + gap * (l.length - 1)));
    const size = Math.round(Math.min((0.8 * s.H) / n / 1.16, (0.84 * s.W) / units)), lh = size * 1.16;
    const ink = col(o.ink || 'black'), onBg = o.bg === 'hi' ? ink : P.hi, onInk = o.bg === 'hi' ? P.hi : P.black, [oi, oj] = o.on || [n, 0];
    ctx.save();
    ctx.font = wk.font(FAMILY, size, '900');
    ctx.textBaseline = 'alphabetic';
    const lw = Math.max(3 * s.u, size * 0.026), bg = col(o.bg || 'white');
    const m = ctx.measureText('国'), asc = m.actualBoundingBoxAscent, desc = m.actualBoundingBoxDescent;
    const x0 = (s.W - units * size) / 2, y0 = (s.H - n * lh) / 2 + (lh - asc - desc) / 2 + asc;
    lines.forEach((line, li) => {
      let x = x0;
      line.forEach((word, wi) => {
        const w = ctx.measureText(word).width, y = y0 + li * lh, st = li < oi || (li === oi && wi < oj) ? -1 : li === oi && wi === oj ? 0 : 1;
        if (st === 0) { ctx.fillStyle = onBg; ctx.fillRect(x - size * 0.1, y - asc - size * 0.09, w + size * 0.2, asc + desc + size * 0.18); }
        if (st > 0) hollow(ctx, word, x, y, ink, bg, lw);
        else { ctx.fillStyle = st === 0 ? onInk : ink; ctx.fillText(word, x, y); }
        x += w + gap * size;
      });
    });
    ctx.restore();
  };

  // —— 极简图形 ——
  // 每个图形：(ctx, s, box, o, card)。box 是本卡那个词的墨迹外框（没有词时为画面中央的一个点）。
  // color 缺省：底是高亮色时用墨色，否则用高亮色。
  const mc = (o, c) => col(o.color || (c.bg === 'hi' ? c.ink || 'black' : 'hi'));
  F.marks = {
    /** 粗线框：沿画面四边，inset 为边距（短边比例），w 线粗。 */
    frame(ctx, s, box, o, c) {
      const d = (o.inset ?? 0.035) * Math.min(s.W, s.H), w = (o.w ?? 22) * s.u;
      ctx.strokeStyle = col(o.color || c.ink || 'black');
      ctx.lineWidth = w;
      ctx.strokeRect(d + w / 2, d + w / 2, s.W - 2 * d - w, s.H - 2 * d - w);
    },
    /** 下划线：垫在词的下面。 */
    underline(ctx, s, box, o, c) {
      const h = Math.max(8 * s.u, box.size * (o.w ?? 0.09));
      ctx.fillStyle = mc(o, c);
      ctx.fillRect(box.x, Math.min(box.y + box.h + box.size * 0.07, s.H * 0.9 - h), box.w, h);
    },
    /** 划线：一道粗杠斜着划掉这个词。 */
    strike(ctx, s, box, o, c) {
      ctx.save();
      ctx.translate(box.x + box.w / 2, box.y + box.h / 2);
      ctx.rotate(((o.rot ?? -7) * Math.PI) / 180);
      ctx.fillStyle = mc(o, c);
      const h = Math.max(10 * s.u, box.size * (o.w ?? 0.16));
      ctx.fillRect(-box.w * 0.58, -h / 2, box.w * 1.16, h);
      ctx.restore();
    },
    /** 词框：围住这个词的粗线框。 */
    box(ctx, s, box, o, c) {
      const pad = box.size * (o.pad ?? 0.14), w = Math.max(6 * s.u, box.size * (o.w ?? 0.05));
      ctx.strokeStyle = mc(o, c);
      ctx.lineWidth = w;
      ctx.strokeRect(box.x - pad, box.y - pad, box.w + pad * 2, box.h + pad * 2);
    },
    /** 箭头：粗块箭头。x, y 是箭尾（比例），len 长度（画宽比例），w 杆粗（短边比例），dir 方向角（度，0 朝右）。 */
    arrow(ctx, s, box, o, c) {
      const len = (o.len ?? 0.3) * s.W, w = (o.w ?? 0.07) * Math.min(s.W, s.H);
      ctx.save();
      ctx.translate((o.x ?? 0.5) * s.W, (o.y ?? 0.5) * s.H);
      ctx.rotate(((o.dir ?? 0) * Math.PI) / 180);
      ctx.fillStyle = col(o.color || c.ink || 'black');
      ctx.beginPath();
      ctx.moveTo(0, -w / 2); ctx.lineTo(len - w * 1.5, -w / 2); ctx.lineTo(len - w * 1.5, -w * 1.3); ctx.lineTo(len, 0); ctx.lineTo(len - w * 1.5, w * 1.3); ctx.lineTo(len - w * 1.5, w / 2); ctx.lineTo(0, w / 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
    /** 色块：x, y, w, h 都是画面比例。放在词的下面请写 under: true。 */
    block(ctx, s, box, o, c) {
      ctx.fillStyle = mc(o, c);
      ctx.fillRect((o.x ?? 0) * s.W, (o.y ?? 0) * s.H, (o.w ?? 1) * s.W, (o.h ?? 1) * s.H);
    },
    /** 格子：一排 n 个粗线格，第 on 格涂实（词落在哪一格就把哪一格涂实，写 under: true）。 */
    cells(ctx, s, box, o, c) {
      const n = o.n ?? 3, m = 0.06 * s.W, g = 0.025 * s.W, cw = (s.W - 2 * m - g * (n - 1)) / n, ch = (o.h ?? 0.5) * s.H, y = (o.y ?? 0.5) * s.H - ch / 2, lw = (o.w ?? 14) * s.u;
      ctx.strokeStyle = ctx.fillStyle = col(o.color || c.ink || 'black');
      ctx.lineWidth = lw;
      for (let i = 0; i < n; i++) {
        const x = m + i * (cw + g);
        if (i === o.on) ctx.fillRect(x, y, cw, ch); else ctx.strokeRect(x + lw / 2, y + lw / 2, cw - lw, ch - lw);
      }
    },
    /** 圆点：句号一样的一个实心圆。x, y 画面比例，r 短边比例。 */
    dot(ctx, s, box, o, c) {
      ctx.fillStyle = mc(o, c);
      ctx.beginPath();
      ctx.arc((o.x ?? 0.5) * s.W, (o.y ?? 0.5) * s.H, (o.r ?? 0.04) * Math.min(s.W, s.H), 0, Math.PI * 2);
      ctx.fill();
    },
  };

  /** 格子在画面里的中心（比例），给落在格里的词定位：F.cellAt(3, 1) → [0.5, 0.5]。 */
  F.cellAt = function (n, i, y = 0.5) {
    const m = 0.06, g = 0.025, cw = (1 - 2 * m - g * (n - 1)) / n;
    return [m + i * (cw + g) + cw / 2, y];
  };

  /** 拍号角标：左下一排小方块（一小节几拍、现在第几拍），右下是「拍序 / 总拍数」。 */
  F.hud = function (ctx, s, o) {
    const u = s.u, d = 20 * u, g = 10 * u, x0 = 0.07 * s.W, y = s.H - 0.075 * s.H - d, n = o.meter ?? 4, on = ((o.i % n) + n) % n;
    ctx.save();
    ctx.fillStyle = ctx.strokeStyle = col(o.ink || 'black');
    ctx.lineWidth = 3 * u;
    for (let k = 0; k < n; k++) {
      if (o.all || (o.i >= 0 && k === on)) ctx.fillRect(x0 + k * (d + g), y, d, d); else ctx.strokeRect(x0 + k * (d + g) + 1.5 * u, y + 1.5 * u, d - 3 * u, d - 3 * u);
    }
    if (o.total) {
      ctx.font = wk.font('JetBrains Mono', Math.round(24 * u), '700');
      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      const pad = (v) => String(v).padStart(2, '0');
      ctx.fillText(`${pad(wk.clamp(o.i + 1, 0, o.total))}/${pad(o.total)}`, 0.93 * s.W, y + d);
    }
    ctx.restore();
  };

  /**
   * 画一张字卡（字段见 TECH.md）。info 由 play 传入：{ i 拍序, q 进卡多久（秒）, total 总拍数, meter 每小节拍数 }。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {object} c 字卡 @param {{i:number, q:number, total?:number, meter?:number}} [info]
   */
  F.card = function (ctx, s, c, info) {
    const ink = c.ink || (c.bg === 'black' ? 'white' : 'black'), cc = { ...c, ink };
    ctx.fillStyle = c.flash && info && info.q < 0.066 ? col(c.flash) : col(c.bg || 'white');
    ctx.fillRect(0, 0, s.W, s.H);
    const marks = c.marks || [], center = { x: s.W / 2, y: s.H / 2, w: 0, h: 0, size: 0.3 * s.H };
    const run = (under, box) => marks.forEach(([name, o = {}]) => { if (!!o.under === under) { ctx.save(); F.marks[name](ctx, s, box, o, cc); ctx.restore(); } });
    run(true, center);
    let box = center;
    if (c.tile) F.tile(ctx, s, c.text, { ink, bg: c.bg, ...c.tile });
    else if (c.rows) F.rows(ctx, s, c.rows.lines, { ink, bg: c.bg, on: c.rows.on });
    else if (c.text) box = F.word(ctx, s, c.text, { ...c, bg: c.bg, ink: c.wordInk || ink });
    run(false, box);
    if (info && c.hud !== false) F.hud(ctx, s, { i: info.i, total: info.total, meter: info.meter, ink, all: c.hudAll });
    return box;
  };

  /**
   * 按拍播放一串字卡：每拍一张，整屏直接换，不做过渡。一拍里要切两三张时，把那一项写成数组（平分这一拍）。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {Array<object|object[]>} cards
   * @param {{bpm:number, offset?:number, first:number, total?:number, meter?:number}} o first 是 cards[0] 对应的全片拍序
   * @returns {{i:number, k:number, card:object}}
   */
  F.play = function (ctx, s, cards, o) {
    const { i, q, b } = F.beat(s.gt, o.bpm, o.offset ?? 0), k = Math.round(wk.clamp(i - o.first, 0, cards.length - 1));
    let c = cards[k], qq = i - o.first === k ? q : 1;
    if (Array.isArray(c)) { const j = Math.min(c.length - 1, Math.floor((q / b) * c.length + 1e-4)); qq = q - (j * b) / c.length; c = c[j]; }
    F.card(ctx, s, c, { i, q: qq, total: o.total, meter: o.meter });
    return { i, k, card: c };
  };
})();
