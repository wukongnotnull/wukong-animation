/* 白板讲解 · 风格积木 —— 挂在 wk.whiteboard 下。依赖 wk.c2d。
 * 会议室里的一块白板：铝边框与笔槽，板面淡淡的反光和擦过的浅痕；
 * 黑、蓝、红、绿四支白板笔的圆头粗线（起收笔圆、偶有断墨），一支白板笔跟着笔画走，
 * 可以用板擦擦掉一块重写，也可以贴一张磁贴便签。
 *
 * 写法：先用 script() 按书写顺序排一串笔画（时长按长度自动算），每帧依次调用
 *   B.room(ctx, s, v) → B.render(ctx, s, v, parts) → B.pen(ctx, s, v, info)
 * 坐标都是白板所在的画布（世界）坐标，长度已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const B = (wk.whiteboard = {});
  const TAU = Math.PI * 2;

  /** 板面、边框与四支白板笔（STYLE.md「2. 色彩」） */
  B.palette = {
    board: '#F3F4F1', // 板面
    wall: '#D6D2C9', // 板外的墙
    frame: '#B9BEC3', // 铝边框
    frameDark: '#8A9096', // 边框阴影、笔槽内侧
    ghost: '#9DA3A8', // 擦过的浅痕
    black: '#25282D',
    blue: '#2257B5',
    red: '#D3392E',
    green: '#2C8F4E',
    note: '#FFE27A', // 磁贴便签
    magnet: '#30343A', // 磁铁
  };
  const P = B.palette;
  /** 笔槽里的笔色顺序 */
  B.inks = ['black', 'blue', 'red', 'green'];

  // ───────────── 取景 ─────────────

  /** 取景变换：以画布上的点 (cx, cy) 为中心放大 zoom 倍。 */
  B.view = function (ctx, s, v) {
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
  };
  /** 两个取景之间插值（倍数按对数插值）。 */
  B.blendView = function (a, b, k) {
    return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
  };
  /** 按时间在一串取景之间走：keys = [[t, view], …]，相邻两个之间 sineInOut。 */
  B.camera = function (t, keys) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t < keys[i][0]) return B.blendView(keys[i - 1][1], keys[i][1], wk.seg(t, keys[i - 1][0], keys[i][0], 'sineInOut'));
    }
    return keys[keys.length - 1][1];
  };
  /** 画布坐标 → 屏幕坐标。 */
  B.toScreen = function (s, v, p) {
    return [(p[0] - v.cx) * v.zoom + s.W / 2, (p[1] - v.cy) * v.zoom + s.H / 2];
  };

  // ───────────── 白板 ─────────────

  /** 板面纹理（缓存）：底色、斜着的一道淡反光、几处擦过没擦净的浅痕。 */
  function surface(w, h, u, seed) {
    return C.cached(`wb-surface:${Math.round(w)}x${Math.round(h)}:${seed}`, w, h, (g, W, H) => {
      const r = wk.rng(seed);
      g.fillStyle = P.board;
      g.fillRect(0, 0, W, H);
      // 反光：一道很宽的斜向亮带，加一道窄的
      for (const [x0, wd, a] of [[0.18, 0.34, 0.55], [0.62, 0.07, 0.35]]) {
        const gr = g.createLinearGradient(W * x0, 0, W * (x0 + wd) + H * 0.4, H);
        gr.addColorStop(0, 'rgba(255,255,255,0)');
        gr.addColorStop(0.5, `rgba(255,255,255,${a})`);
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr;
        g.fillRect(0, 0, W, H);
      }
      // 擦过的浅痕：几片横向来回的灰雾，里面残着一点旧字迹
      g.save();
      g.filter = `blur(${10 * u}px)`;
      for (let i = 0; i < 5; i++) {
        const cx = r.range(0.1, 0.9) * W, cy = r.range(0.15, 0.85) * H, ew = r.range(0.12, 0.25) * W, eh = r.range(0.05, 0.1) * H;
        g.fillStyle = C.rgba(P.ghost, r.range(0.05, 0.08));
        g.beginPath();
        g.ellipse(cx, cy, ew / 2, eh / 2, r.range(-0.08, 0.08), 0, TAU);
        g.fill();
      }
      g.restore();
      g.save();
      g.strokeStyle = C.rgba(P.ghost, 0.08);
      g.lineCap = 'round';
      g.lineWidth = 4 * u;
      for (let i = 0; i < 9; i++) {
        const x = r.range(0.05, 0.9) * W, y = r.range(0.1, 0.9) * H, L = r.range(40, 160) * u;
        g.beginPath();
        g.moveTo(x, y);
        g.bezierCurveTo(x + L * 0.3, y - r.range(-30, 30) * u, x + L * 0.7, y + r.range(-30, 30) * u, x + L, y + r.range(-10, 10) * u);
        g.stroke();
      }
      g.restore();
    });
  }

  /**
   * 墙、铝边框、板面与笔槽（笔槽里躺着四支笔和一块板擦）。每帧第一句。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {{cx:number, cy:number, zoom:number}} v
   * @param {{board:number[], seed?:number, using?:string, erasing?:boolean}} o
   *   board 板面 [x, y, w, h]（画布坐标）；using 正在用的笔色名（那支不在笔槽里）；erasing 板擦正拿在手里
   */
  B.room = function (ctx, s, v, o) {
    const u = s.u, [x, y, w, h] = o.board, f = 22 * u;
    const gr = ctx.createLinearGradient(0, 0, 0, s.H);
    gr.addColorStop(0, '#DCD8CF');
    gr.addColorStop(1, '#CFCBC2');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, s.W, s.H);
    ctx.save();
    B.view(ctx, s, v);
    // 板在墙上的投影
    ctx.save();
    ctx.shadowColor = 'rgba(40,35,25,0.28)';
    ctx.shadowBlur = 26 * u * v.zoom;
    ctx.shadowOffsetY = 10 * u * v.zoom;
    ctx.fillStyle = P.frame;
    ctx.fillRect(x - f, y - f, w + 2 * f, h + 2 * f);
    ctx.restore();
    // 铝边框：上亮下暗的拉丝感，内侧一道暗线
    const fg = ctx.createLinearGradient(0, y - f, 0, y + h + f);
    fg.addColorStop(0, '#D5D9DD');
    fg.addColorStop(0.5, P.frame);
    fg.addColorStop(1, '#A3A9AF');
    ctx.fillStyle = fg;
    ctx.fillRect(x - f, y - f, w + 2 * f, h + 2 * f);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x - f, y - f, w + 2 * f, 3 * u);
    ctx.fillStyle = P.frameDark;
    ctx.fillRect(x - 3 * u, y - 3 * u, w + 6 * u, h + 6 * u);
    // 四角的塑料护角
    ctx.fillStyle = '#7E848A';
    for (const [cx, cy] of [[x - f, y - f], [x + w, y - f], [x - f, y + h], [x + w, y + h]]) {
      ctx.beginPath();
      ctx.roundRect(cx - 2 * u, cy - 2 * u, f + 4 * u, f + 4 * u, 6 * u);
      ctx.fill();
    }
    ctx.drawImage(surface(w, h, u, o.seed ?? 1), x, y, w, h);
    // 笔槽：边框下方伸出的一条浅槽
    const ty = y + h + f, tw = w * 0.72, tx = x + (w - tw) / 2, th = 40 * u;
    ctx.save();
    ctx.shadowColor = 'rgba(40,35,25,0.25)';
    ctx.shadowBlur = 12 * u * v.zoom;
    ctx.shadowOffsetY = 6 * u * v.zoom;
    const tg = ctx.createLinearGradient(0, ty, 0, ty + th);
    tg.addColorStop(0, '#9CA2A8');
    tg.addColorStop(0.35, '#C8CDD1');
    tg.addColorStop(1, '#A8AEB4');
    ctx.fillStyle = tg;
    ctx.beginPath();
    ctx.moveTo(tx, ty); ctx.lineTo(tx + tw, ty); ctx.lineTo(tx + tw - 10 * u, ty + th); ctx.lineTo(tx + 10 * u, ty + th);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // 笔槽里的笔（正在用的那支不在）与板擦
    B.inks.forEach((name, i) => {
      if (name === o.using) return;
      lyingMarker(ctx, u, tx + tw * 0.08 + i * 150 * u, ty + 15 * u, P[name]);
    });
    if (!o.erasing) eraserShape(ctx, u, tx + tw * 0.8, ty + 2 * u, 1, 'tray');
    ctx.restore();
  };

  /** 躺在笔槽里的一支笔（侧面） */
  function lyingMarker(ctx, u, x, y, color) {
    const L = 128 * u, r = 9 * u;
    ctx.save();
    ctx.fillStyle = '#ECEDEA';
    ctx.beginPath(); ctx.roundRect(x, y - r, L * 0.78, r * 2, r); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x + L * 0.62, y - r - 1 * u, L * 0.38, r * 2 + 2 * u, r); ctx.fill(); // 笔帽
    ctx.fillRect(x + 6 * u, y - r, 8 * u, r * 2); // 尾端色环
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(x + 4 * u, y - r * 0.6, L * 0.9, 2.5 * u);
    ctx.restore();
  }

  /** 板擦：上面塑料壳，下面一条灰色毛毡。mode 'tray' 平放在笔槽；'board' 按在板上（俯视） */
  function eraserShape(ctx, u, x, y, sc, mode) {
    const w = 150 * u * sc, h = (mode === 'tray' ? 30 : 64) * u * sc;
    ctx.save();
    if (mode === 'board') {
      ctx.shadowColor = 'rgba(30,30,30,0.3)';
      ctx.shadowBlur = 14 * u * sc;
      ctx.shadowOffsetX = 6 * u * sc;
      ctx.shadowOffsetY = 8 * u * sc;
    }
    ctx.fillStyle = '#5A6068';
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 8 * u * sc); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#3F7CC0';
    ctx.beginPath(); ctx.roundRect(x - w / 2 + 5 * u * sc, y - h / 2 + 4 * u * sc, w - 10 * u * sc, h * (mode === 'tray' ? 0.55 : 0.7), 7 * u * sc); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(x - w / 2 + 14 * u * sc, y - h / 2 + 8 * u * sc, w - 28 * u * sc, 3 * u * sc);
    ctx.restore();
  }

  // ───────────── 排笔画 ─────────────

  /** 折线 → 手写路径：长直段中间略有起伏，转角保持尖。 */
  function handPath(pts, o, u, seed) {
    if (o.curve) return C.smoothPath(pts, 2.5 * u);
    const nz = wk.noise(seed), wob = (o.wobble ?? 1) * 1.4 * u, out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      const n = Math.max(1, Math.round(L / (60 * u))), c = Math.min(5 * u, L * 0.12) / L;
      for (let k = 0; k < n; k++) {
        const t = k / n, off = k === 0 ? 0 : wob * nz.n1(seed * 1.3 + i * 4.7 + k * 0.8);
        out.push([a[0] + dx * t - (dy / L) * off, a[1] + dy * t + (dx / L) * off]);
        if (k === 0 && i > 0) out.push([a[0] + dx * c, a[1] + dy * c]); // 转角处多一个点，转角不被圆滑成弧
      }
      if (i < pts.length - 2) out.push([b[0] - dx * c, b[1] - dy * c]);
    }
    out.push(pts[pts.length - 1]);
    return C.smoothPath(out, 2.5 * u);
  }

  /**
   * 书写脚本：按顺序排笔画，每笔的起止时间按长度自动算，笔与笔之间留一点抬笔的空。
   * 在某个取景下写的东西按这个取景的倍数折算线宽与速度，屏幕上一样粗、一样快。
   * @param {object} o
   * @param {number} o.u
   * @param {number} [o.zoom=1]      书写时的取景倍数
   * @param {number} [o.start=0]     第一笔的时间（秒，本镜内）
   * @param {number} [o.speed=1900]  运笔速度（屏幕上 1080p 像素 / 秒）
   * @param {number} [o.gap=0.07]    抬笔间隔（秒）
   * @param {number} [o.width=7]     缺省线宽（屏幕上 1080p 像素）
   * @param {number} [o.perChar=0.08] 每个字的书写时长（秒，空格不算）
   * @param {number} [o.seed=1]
   * @returns {object} 带 stroke / text / circle / arrow / box / bar / dashes / erase / note / at / wait 的链式对象；.items 是排好的笔画，.t 是下一笔的时间
   */
  B.script = function (o) {
    const u = o.u, z = o.zoom ?? 1;
    const st = { t: o.start ?? 0, seed: (o.seed ?? 1) * 89 };
    const speed = ((o.speed ?? 1900) * u) / z, gap = o.gap ?? 0.07, width = ((o.width ?? 7) * u) / z, perChar = o.perChar ?? 0.08;
    const items = [];
    const push = (it, dur, g) => {
      it.t0 = st.t;
      it.t1 = st.t + dur;
      st.t = it.t1 + (g ?? gap);
      items.push(it);
      return api;
    };
    const api = {
      items,
      u,
      zoom: z,
      get t() { return st.t; },
      at(t) { st.t = t; return api; },
      wait(dt) { st.t += dt; return api; },
      /**
       * 一笔：so = { color, width（屏幕像素）, curve, dur, speed（倍数）, gap, wobble, dry（0..1 断墨程度，缺省按种子随机） }
       */
      stroke(pts, so = {}) {
        const seed = ++st.seed, path = handPath(pts, so, u, seed), r = wk.rng(seed);
        const dur = so.dur ?? wk.clamp(path.total / (speed * (so.speed ?? 1)), 0.06, 1.5);
        const dry = so.dry ?? (r() < 0.3 ? r.range(0.3, 0.7) : 0);
        return push({ kind: 'ink', path, color: so.color || P.black, width: so.width ? (so.width * u) / z : width, dry, seed }, dur, so.gap);
      },
      /** 手写字：so = { x, y（基线）, size, color, align, track, bold（描边加粗，相对字号，缺省 0.05）, dur, gap } */
      text(str, so) {
        const chars = [...str];
        return push({ kind: 'text', str, chars, x: so.x, y: so.y, size: so.size, color: so.color || P.black, align: so.align || 'left', track: so.track ?? 0.05, bold: so.bold ?? 0.05 }, so.dur ?? chars.filter((ch) => ch.trim()).length * perChar, so.gap);
      },
      /** 手画圆：一圈多一点、首尾错开。so 另收 turns（缺省 1.06）、start、tilt */
      circle(x, y, rx, ry, so = {}) {
        const r = wk.rng(st.seed + 5), turns = so.turns ?? 1.06, a0 = so.start ?? -2, tilt = so.tilt ?? 0, n = Math.max(24, Math.round(turns * 40)), pts = [];
        const ct = Math.cos(tilt), sn = Math.sin(tilt);
        for (let i = 0; i <= n; i++) {
          const a = a0 + (i / n) * turns * TAU, k = 1 + 0.03 * (i / n) + r.range(-0.005, 0.005);
          const px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k;
          pts.push([x + px * ct - py * sn, y + px * sn + py * ct]);
        }
        return api.stroke(pts, { ...so, curve: true, speed: so.speed ?? 1.4 });
      },
      /** 箭头：一根线，再一笔折出箭头。so 另收 head（屏幕像素） */
      arrow(pts, so = {}) {
        api.stroke(pts, { ...so, gap: 0.04 });
        const [x, y] = pts[pts.length - 1], path = items[items.length - 1].path, q = path.pts[Math.max(0, path.pts.length - 6)];
        const a = Math.atan2(y - q[1], x - q[0]), h = ((so.head ?? 30) * u) / z;
        return api.stroke([[x - Math.cos(a - 0.5) * h, y - Math.sin(a - 0.5) * h], [x, y], [x - Math.cos(a + 0.5) * h, y - Math.sin(a + 0.5) * h]], { color: so.color, width: so.width, wobble: 0.2, gap: so.gap, speed: 0.7, dry: 0 });
      },
      /** 方框：四条边一笔一笔画，转角略出头。so 同 stroke */
      box(x, y, w, h, so = {}) {
        const e = ((so.over ?? 6) * u) / z;
        const sides = [[[x - e, y], [x + w + e * 0.5, y]], [[x + w, y - e * 0.5], [x + w, y + h + e]], [[x + w + e * 0.5, y + h], [x - e, y + h]], [[x, y + h + e * 0.5], [x, y - e]]];
        sides.forEach((sd, i) => api.stroke(sd, { ...so, gap: i < 3 ? 0.03 : so.gap }));
        return api;
      },
      /** 柱子：左、上、右三边一笔折下来，再在里面斜着涂几道。so 另收 fill（涂色的颜色）、spacing（屏幕像素） */
      bar(x, base, w, h, so = {}) {
        api.stroke([[x, base], [x, base - h], [x + w, base - h], [x + w, base]], { ...so, gap: 0.03, wobble: 0.6 });
        const sp = ((so.spacing ?? 20) * u) / z, pts = [];
        let flip = false;
        for (let d = sp * 0.6; d < w + h - sp * 0.3; d += sp) {
          // 45° 斜线与柱子的交线
          const a = [x + Math.min(d, w), base - Math.max(0, d - w)], b = [x + Math.max(0, d - h), base - Math.min(d, h)];
          const ins = (p) => [wk.clamp(p[0], x + 4 * u / z, x + w - 4 * u / z), wk.clamp(p[1], base - h + 4 * u / z, base - 3 * u / z)];
          pts.push(...(flip ? [ins(b), ins(a)] : [ins(a), ins(b)]));
          flip = !flip;
        }
        if (pts.length >= 2) api.stroke(pts, { color: so.fill || so.color, width: (so.width ?? 7) * 0.6, wobble: 0.3, speed: 3.5, gap: so.gap, dry: 0.5 });
        return api;
      },
      /** 虚线：从 a 到 b 的 n 段短线。 */
      dashes(a, b, n, so = {}) {
        for (let i = 0; i < n; i++) {
          const k0 = i / n, k1 = (i + 0.5) / n;
          api.stroke([[wk.lerp(a[0], b[0], k0), wk.lerp(a[1], b[1], k0)], [wk.lerp(a[0], b[0], k1), wk.lerp(a[1], b[1], k1)]], { wobble: 0, dry: 0, ...so, gap: i < n - 1 ? 0.025 : so.gap });
        }
        return api;
      },
      /**
       * 板擦：在矩形里横着来回擦（从上往下），擦过的地方只留一点浅痕；之后写的不受影响。擦的时候笔不在画面里，擦完 0.45 秒再写下一笔。
       * @param {number[]} rect [x, y, w, h]
       * @param {{passes?:number, dur?:number, gap?:number}} [so]
       */
      erase(rect, so = {}) {
        const [x, y, w, h] = rect, n = so.passes ?? Math.max(2, Math.round(h / (52 * u))), pts = [];
        for (let i = 0; i < n; i++) {
          const yy = y + (h * (i + 0.5)) / n;
          pts.push(...(i % 2 ? [[x + w, yy], [x, yy]] : [[x, yy], [x + w, yy]]));
        }
        return push({ kind: 'erase', path: C.smoothPath(pts, 3 * u), width: Math.max(64 * u, (h / n) * 1.5), seed: ++st.seed }, so.dur ?? 0.3 * n, so.gap ?? 0.45);
      },
      /** 磁贴便签：一张便签啪地贴上，上面一颗圆磁铁。so = { x, y, w, h, text, size, color（字色）, rot, dur, gap } */
      note(so) {
        return push({ kind: 'note', ...so, rot: so.rot ?? -0.03, seed: ++st.seed }, so.dur ?? 0.25, so.gap ?? 0.1);
      },
    };
    return api;
  };

  // ───────────── 画笔画 ─────────────

  function cut(path, end) {
    const pts = path.pts, len = path.len, out = [];
    for (let i = 0; i < pts.length && len[i] <= end; i++) out.push(pts[i]);
    const n = out.length;
    if (n && n < pts.length && end > len[n - 1]) {
      const a = pts[n - 1], b = pts[n], k = (end - len[n - 1]) / (len[n] - len[n - 1] || 1);
      out.push([wk.lerp(a[0], b[0], k), wk.lerp(a[1], b[1], k)]);
    }
    return out;
  }

  function poly(g, pts) {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  }

  /** 白板笔的一笔：圆头等宽，中间比两边略浅；dry 段出现顺着笔走向的断墨细纹。 */
  function ink(g, it, k) {
    const pts = cut(it.path, (it.path.total || 1) * k);
    if (!pts.length) return null;
    if (pts.length === 1) pts.push([pts[0][0] + 0.01, pts[0][1]]);
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = it.color;
    g.lineWidth = it.width;
    poly(g, pts);
    g.stroke();
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 0.1;
    g.lineWidth = it.width * 0.42;
    g.stroke();
    if (it.dry > 0 && pts.length > 6) {
      // 断墨：在路径后段，沿着走向挖掉几道细纹
      const r = wk.rng(it.seed + 3), from = Math.floor(pts.length * r.range(0.35, 0.6));
      const seg = pts.slice(from);
      g.globalAlpha = 0.55 * it.dry;
      g.lineWidth = it.width * 0.13;
      for (const off of [-0.3, 0.05, 0.28]) {
        g.beginPath();
        seg.forEach(([x, y], i) => {
          const p0 = seg[Math.max(0, i - 1)], p1 = seg[Math.min(seg.length - 1, i + 1)];
          let nx = -(p1[1] - p0[1]), ny = p1[0] - p0[0];
          const l = Math.hypot(nx, ny) || 1;
          nx /= l; ny /= l;
          const px = x + nx * off * it.width, py = y + ny * off * it.width;
          i ? g.lineTo(px, py) : g.moveTo(px, py);
        });
        g.stroke();
      }
    }
    g.restore();
    return pts[pts.length - 1];
  }

  function measureText(g, it) {
    if (it._ws) return;
    g.save();
    g.font = wk.font('Long Cang', Math.round(it.size));
    it._ws = it.chars.map((ch) => g.measureText(ch).width);
    g.restore();
    const tr = it.track * it.size, total = it._ws.reduce((a, b) => a + b, 0) + tr * (it.chars.length - 1);
    it._x0 = it.align === 'center' ? it.x - total / 2 : it.align === 'right' ? it.x - total : it.x;
    it._w = total;
  }

  /** 手写字：描边加粗成白板笔的粗细，逐字从左往右写出；返回笔尖。 */
  function text(g, it, k) {
    measureText(g, it);
    const n = it.chars.length, tr = it.track * it.size;
    let x = it._x0, tip = null;
    g.save();
    g.font = wk.font('Long Cang', Math.round(it.size));
    g.textBaseline = 'alphabetic';
    g.fillStyle = g.strokeStyle = it.color;
    g.lineJoin = 'round';
    g.lineWidth = it.size * it.bold;
    it.chars.forEach((ch, i) => {
      const kc = wk.clamp(k * n - i);
      if (kc > 0) {
        g.save();
        g.beginPath();
        g.rect(x - it.size * 0.12, it.y - it.size * 1.15, (it._ws[i] + it.size * 0.24) * kc, it.size * 1.6);
        g.clip();
        g.fillText(ch, x, it.y);
        if (it.bold) g.strokeText(ch, x, it.y);
        g.restore();
        if (kc < 1) tip = [x + it._ws[i] * kc, it.y - it.size * (0.4 + 0.25 * Math.sin(kc * Math.PI * 4))];
      }
      x += it._ws[i] + tr;
    });
    g.restore();
    return tip || [x - tr, it.y - it.size * 0.3];
  }

  /** 板擦擦过：沿来回的路径挖掉已写的笔迹，只留 8% 的浅痕。返回板擦中心。 */
  function erase(g, it, k) {
    const pts = cut(it.path, (it.path.total || 1) * k);
    if (pts.length < 1) return null;
    if (pts.length === 1) pts.push([pts[0][0] + 0.01, pts[0][1]]);
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = 0.92;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.lineWidth = it.width;
    poly(g, pts);
    g.stroke();
    g.restore();
    return pts[pts.length - 1];
  }

  /** 磁贴便签 */
  function note(ctx, it, k, u) {
    const e = wk.ease.cubicOut(k), sc = 1.1 - 0.1 * e, lift = (1 - e) * 14 * u;
    ctx.save();
    ctx.translate(it.x + it.w / 2, it.y + it.h / 2);
    ctx.rotate(it.rot);
    ctx.scale(sc, sc);
    ctx.globalAlpha = Math.min(1, k * 3);
    ctx.shadowColor = 'rgba(40,35,20,0.28)';
    ctx.shadowBlur = (6 + lift) * u;
    ctx.shadowOffsetX = (2 + lift * 0.5) * u;
    ctx.shadowOffsetY = (4 + lift) * u;
    ctx.fillStyle = P.note;
    ctx.beginPath();
    ctx.moveTo(-it.w / 2, -it.h / 2); ctx.lineTo(it.w / 2, -it.h / 2); ctx.lineTo(it.w / 2, it.h / 2 - 10 * u); ctx.lineTo(it.w / 2 - 16 * u, it.h / 2); ctx.lineTo(-it.w / 2, it.h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(140,110,20,0.12)';
    ctx.fillRect(-it.w / 2, -it.h / 2, it.w, 16 * u);
    if (it.text) {
      ctx.font = wk.font('Long Cang', Math.round(it.size));
      ctx.fillStyle = ctx.strokeStyle = it.color || P.black;
      ctx.lineWidth = it.size * 0.04;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const lines = String(it.text).split('\n');
      lines.forEach((ln, i) => {
        const yy = (i - (lines.length - 1) / 2) * it.size * 1.15 + it.h * 0.06;
        ctx.fillText(ln, 0, yy);
        ctx.strokeText(ln, 0, yy);
      });
    }
    // 圆磁铁：压在便签上沿
    const my = -it.h / 2 + 4 * u, mr = 17 * u;
    ctx.shadowColor = 'rgba(0,0,0,0.3)';
    ctx.shadowBlur = 6 * u;
    ctx.shadowOffsetY = (3 + lift) * u;
    ctx.fillStyle = P.magnet;
    ctx.beginPath(); ctx.arc(0, my, mr, 0, TAU); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath(); ctx.arc(-mr * 0.3, my - mr * 0.3, mr * 0.35, 0, TAU); ctx.fill();
    ctx.restore();
  }

  function ends(it) {
    if (it.kind === 'text') return [[it._x0, it.y - it.size * 0.5], [it._x0 + it._w, it.y - it.size * 0.3]];
    if (it.kind === 'note') return [[it.x + it.w / 2, it.y], [it.x + it.w / 2, it.y]];
    const p = it.path.pts;
    return [p[0], p[p.length - 1]];
  }

  /**
   * 按时间画出几组笔画（含板擦与便签），并算出白板笔与板擦的位置。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {{cx:number, cy:number, zoom:number}} v
   * @param {{items:object[], t:number}[]} parts 每组笔画与它的时间（写完的组给 t: Infinity）；笔跟着最后一组走
   * @returns {{tip:number[]|null, color:string, down:boolean, alpha:number, eraser:number[]|null, eraserAlpha:number}}
   *   tip、eraser 都是画布坐标
   */
  B.render = function (ctx, s, v, parts) {
    const u = s.u, layer = C.offscreen(s.W, s.H).ctx, notes = [];
    layer.save();
    B.view(layer, s, v);
    const tips = new Map();
    for (const part of parts) {
      for (const it of part.items) {
        if (it.kind === 'text') measureText(layer, it);
        const k = it.t1 <= part.t ? 1 : wk.clamp((part.t - it.t0) / (it.t1 - it.t0 || 1));
        if (k <= 0) continue;
        if (it.kind === 'note') { notes.push([it, k]); continue; }
        const tip = it.kind === 'erase' ? erase(layer, it, k) : it.kind === 'text' ? text(layer, it, k) : ink(layer, it, k);
        if (k < 1) tips.set(it, tip);
      }
    }
    layer.restore();
    // 白板笔墨略透：multiply 叠到板面上，板面的反光与浅痕透出来一点
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 0.94;
    ctx.drawImage(layer.canvas, 0, 0);
    ctx.restore();
    ctx.save();
    B.view(ctx, s, v);
    for (const [it, k] of notes) note(ctx, it, k, u);
    ctx.restore();
    return toolsOf(parts[parts.length - 1], tips, u);
  };

  /** 笔与板擦的位置：写的时候在笔尖；两笔之间抬笔移过去；擦的时候笔不在、板擦在。 */
  function toolsOf(part, tips, u) {
    const items = part.items, t = part.t, out = { tip: null, color: P.black, down: false, alpha: 0, eraser: null, eraserAlpha: 0 };
    if (!items.length || !isFinite(t)) return out;
    // 板擦：擦之前 0.3 秒从起点落下，擦完 0.3 秒内拿走
    for (const it of items) {
      if (it.kind !== 'erase') continue;
      const [a, b] = ends(it);
      if (t >= it.t0 - 0.3 && t < it.t1 + 0.25) {
        out.eraser = t < it.t0 ? a : t >= it.t1 ? b : tips.get(it) || a;
        out.eraserAlpha = t < it.t0 ? wk.seg(t, it.t0 - 0.3, it.t0 - 0.1) : t >= it.t1 ? 1 - wk.seg(t, it.t1 + 0.05, it.t1 + 0.25) : 1;
      }
      if (t >= it.t0 && t < it.t1) return out; // 擦的时候笔不在画面里
    }
    const pen = items.filter((it) => it.kind === 'ink' || it.kind === 'text');
    for (const it of pen) if (t >= it.t0 && t < it.t1 && tips.get(it)) return { ...out, tip: tips.get(it), color: it.color, down: true, alpha: 1 };
    let prev = null, next = null;
    for (const it of items) {
      if (it.t1 <= t && (!prev || it.t1 >= prev.t1)) prev = it;
      if (it.t0 > t && (!next || it.t0 < next.t0)) next = it;
    }
    const isPen = (it) => it && (it.kind === 'ink' || it.kind === 'text');
    if (isPen(prev) && isPen(next) && next.t0 - prev.t1 <= 0.9) {
      const k = wk.seg(t, prev.t1, next.t0, 'sineInOut'), a = ends(prev)[1], b = ends(next)[0];
      return { ...out, tip: [wk.lerp(a[0], b[0], k), wk.lerp(a[1], b[1], k)], color: k < 0.5 ? prev.color : next.color, down: false, alpha: 1 };
    }
    // 拿起笔：从右下方移进来；放下笔：往右下方移走（离得越远越淡）
    const away = (p, k) => [p[0] + k * k * 300 * u, p[1] + k * k * 380 * u];
    if (isPen(next) && t > next.t0 - 0.45) {
      const k = 1 - wk.seg(t, next.t0 - 0.45, next.t0 - 0.05, 'sineOut');
      return { ...out, tip: away(ends(next)[0], k), color: next.color, down: false, alpha: 1 - wk.seg(k, 0.6, 1) };
    }
    if (isPen(prev) && t < prev.t1 + 0.5) {
      const k = wk.seg(t, prev.t1 + 0.05, prev.t1 + 0.5, 'sineIn');
      return { ...out, tip: away(ends(prev)[1], k), color: prev.color, down: false, alpha: 1 - wk.seg(k, 0.6, 1) };
    }
    return out;
  }

  /** 当前正在用的笔色名（给 room 的 using，那支笔不在笔槽里） */
  B.inkName = function (color) {
    return B.inks.find((n) => P[n] === color) || null;
  };

  /**
   * 白板笔与板擦：笔斜着握，笔尖落在笔迹上（只画笔，不画手）；抬笔时笔离板面、影子拉开。每帧最后一句。
   * 笔和板擦的大小跟着取景放大，但按倍数的平方根放大，特写里也不会挡住半个画面。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {{cx:number, cy:number, zoom:number}} v
   * @param {object} info B.render 的返回值
   */
  B.pen = function (ctx, s, v, info) {
    const u = s.u, sc = Math.sqrt(v.zoom);
    if (info.eraser && info.eraserAlpha > 0) {
      const [ex, ey] = B.toScreen(s, v, info.eraser);
      ctx.save();
      ctx.globalAlpha = info.eraserAlpha;
      eraserShape(ctx, u, ex, ey, sc, 'board');
      ctx.restore();
    }
    if (!info.tip || info.alpha <= 0) return;
    const [x, y] = B.toScreen(s, v, info.tip), L = 210 * u * sc, r = 15 * u * sc, lift = info.down ? 0 : 10 * u * sc, ang = -0.95;
    ctx.save();
    ctx.globalAlpha = info.alpha;
    ctx.translate(x, y);
    // 影子：落在板面上，往右下偏；抬笔时拉开、变淡
    ctx.save();
    ctx.translate((10 * u * sc + lift * 1.6), (14 * u * sc + lift * 2));
    ctx.rotate(ang);
    ctx.filter = `blur(${(5 + lift / (u * sc)) * u * sc * 0.8}px)`;
    ctx.fillStyle = `rgba(30,30,30,${info.down ? 0.22 : 0.14})`;
    ctx.beginPath(); ctx.roundRect(r * 1.2, -r, L, r * 2, r); ctx.fill();
    ctx.restore();
    ctx.translate(-lift * 0.3, -lift);
    ctx.rotate(ang);
    // 笔尖：圆头毛毡 + 锥形前端
    ctx.fillStyle = info.color;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.38, 0, TAU); ctx.fill();
    ctx.fillStyle = '#E3E4E1';
    ctx.beginPath(); ctx.moveTo(r * 0.25, -r * 0.4); ctx.lineTo(r * 1.5, -r * 0.85); ctx.lineTo(r * 1.5, r * 0.85); ctx.lineTo(r * 0.25, r * 0.4); ctx.closePath(); ctx.fill();
    // 笔杆
    const bg = ctx.createLinearGradient(0, -r, 0, r);
    bg.addColorStop(0, '#FFFFFF');
    bg.addColorStop(0.45, '#F1F2EF');
    bg.addColorStop(1, '#C9CBC8');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(r * 1.45, -r, L - r * 1.45, r * 2, r * 0.5); ctx.fill();
    // 握把色带与尾端笔帽（套在笔尾）
    ctx.fillStyle = info.color;
    ctx.fillRect(r * 1.6, -r, r * 0.9, r * 2);
    ctx.beginPath(); ctx.roundRect(L - r * 2.6, -r * 1.08, r * 2.9, r * 2.16, r * 0.7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fillRect(L - r * 2.4, -r * 0.8, r * 2.4, r * 0.3);
    ctx.fillRect(r * 2.6, -r * 0.62, L - r * 5.4, r * 0.22);
    ctx.restore();
  };

  /** 量一行字的宽度（与 text 同字体与字距）。 */
  B.measure = function (ctx, str, size, track = 0.05) {
    ctx.save();
    ctx.font = wk.font('Long Cang', Math.round(size));
    const w = [...str].reduce((a, ch) => a + ctx.measureText(ch).width, 0) + track * size * ([...str].length - 1);
    ctx.restore();
    return w;
  };
})();
