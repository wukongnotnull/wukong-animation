/* 平板速写讲解 · 风格积木 —— 挂在 wk.tablet 下。依赖 wk.c2d。
 * 数位板上边写边讲：近黑的无限画布、细而匀的发亮笔迹（带一点压感）、四五种明亮笔色、
 * 一个跟着笔画走的笔尖光标，写满一块就把画布平移到新的空白处。
 *
 * 写法：先用 script() 按书写顺序排一串笔画（时长按长度自动算，匀速偏快），
 * 每帧用 render() 按时间画出，再用 hud() 画工具条、缩放比例与笔尖光标。
 *   const sc = T.script({ u, zoom: 1.75, start: 0.1 });
 *   sc.circle(x, y, r, r, { color: P.cyan }).stroke([[x0, y0], [x1, y1]], { color: P.pink }).text('地轴', { x, y, size });
 *   const info = T.render(ctx, s, v, [{ items: done, t: Infinity }, { items: sc.items, t }]);
 *   T.hud(ctx, s, v, info);
 * 坐标都是画布（世界）坐标，长度已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const T = (wk.tablet = {});
  const TAU = Math.PI * 2;

  /** 画布与五支笔（STYLE.md「2. 色彩」） */
  T.palette = {
    canvas: '#15171C', // 近黑画布
    grid: '#23262E', // 画布上极淡的定位点
    ui: '#1D2027', // 工具条底
    uiLine: '#2E323B', // 工具条描边
    dim: '#7A8090', // 签注、缩放比例
    white: '#F2F3EE', // 结构、标题、说明
    yellow: '#FFD54A', // 光、太阳、结论
    cyan: '#46D3F2', // 主体（地球）
    pink: '#FF6EA6', // 关键概念、圈重点
    green: '#7CE38B', // 结果、分类
  };
  const P = T.palette;
  /** 工具条上的笔色顺序 */
  T.inks = ['white', 'yellow', 'cyan', 'pink', 'green'];

  // ───────────── 取景 ─────────────

  /** 取景变换：以画布上的点 (cx, cy) 为中心放大 zoom 倍。 */
  T.view = function (ctx, s, v) {
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(v.zoom, v.zoom);
    ctx.translate(-v.cx, -v.cy);
  };

  /** 两个取景之间插值（倍数按对数插值，推拉速度均匀）。 */
  T.blendView = function (a, b, k) {
    return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
  };

  /** 按时间在一串取景之间走：keys = [[t, view], …]，相邻两个之间 sineInOut。 */
  T.camera = function (t, keys) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      if (t < keys[i][0]) return T.blendView(keys[i - 1][1], keys[i][1], wk.seg(t, keys[i - 1][0], keys[i][0], 'sineInOut'));
    }
    return keys[keys.length - 1][1];
  };

  /** 画布坐标 → 屏幕坐标。 */
  T.toScreen = function (s, v, p) {
    return [(p[0] - v.cx) * v.zoom + s.W / 2, (p[1] - v.cy) * v.zoom + s.H / 2];
  };

  /**
   * 无限画布：近黑底色、跟着取景平移缩放的极淡定位点（点的大小在屏幕上不变）、很轻的四边暗角。每帧第一句。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {{cx:number, cy:number, zoom:number}} v
   * @param {{step?:number, grid?:boolean}} [o] step 定位点间距（画布坐标，1080p 像素，缺省 64）
   */
  T.canvas = function (ctx, s, v, o = {}) {
    const u = s.u;
    ctx.fillStyle = P.canvas;
    ctx.fillRect(0, 0, s.W, s.H);
    if (o.grid !== false) {
      let step = (o.step ?? 64) * u;
      while (step * v.zoom < 34 * u) step *= 2; // 拉远时隔一个画一个，点不糊成一片
      const hw = s.W / 2 / v.zoom, hh = s.H / 2 / v.zoom, r = 1.6 * u;
      ctx.fillStyle = P.grid;
      ctx.beginPath();
      for (let y = Math.floor((v.cy - hh) / step) * step; y <= v.cy + hh + step; y += step) {
        for (let x = Math.floor((v.cx - hw) / step) * step; x <= v.cx + hw + step; x += step) {
          const [px, py] = T.toScreen(s, v, [x, y]);
          ctx.moveTo(px + r, py);
          ctx.arc(px, py, r, 0, TAU);
        }
      }
      ctx.fill();
    }
    ctx.drawImage(C.cached(`tab-vignette:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.5, w / 2, h / 2, Math.hypot(w, h) * 0.6);
      gr.addColorStop(0, 'rgba(0,0,0,0)');
      gr.addColorStop(1, 'rgba(0,0,0,0.16)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h);
    }), 0, 0);
  };

  // ───────────── 排笔画 ─────────────

  /** 折线 → 手写的平滑路径：长直段加极轻的低频起伏（数字笔迹干净，只留一点手感）。 */
  function handPath(pts, o, u, seed) {
    if (o.curve) return C.smoothPath(pts, 2 * u);
    const nz = wk.noise(seed), wob = (o.wobble ?? 1) * 0.9 * u, out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      const n = Math.max(1, Math.round(L / (70 * u)));
      for (let k = 0; k < n; k++) {
        const t = k / n, off = k === 0 ? 0 : wob * nz.n1(seed * 1.7 + i * 5.1 + k * 0.9);
        out.push([a[0] + dx * t - (dy / L) * off, a[1] + dy * t + (dx / L) * off]);
      }
    }
    out.push(pts[pts.length - 1]);
    return C.smoothPath(out, 2 * u);
  }

  /**
   * 书写脚本：按顺序排笔画，每笔的起止时间按长度自动算（匀速），笔与笔之间留一点抬笔的空。
   * 在某个取景下写的字和线，按这个取景的倍数折算粗细与速度，屏幕上看起来一样细、一样快。
   * @param {object} o
   * @param {number} o.u
   * @param {number} [o.zoom=1]     书写时的取景倍数
   * @param {number} [o.start=0]    第一笔的时间（秒，本镜内）
   * @param {number} [o.speed=2800] 运笔速度（屏幕上 1080p 像素 / 秒）
   * @param {number} [o.gap=0.05]   抬笔间隔（秒）
   * @param {number} [o.width=3.6]  缺省线宽（屏幕上 1080p 像素）
   * @param {number} [o.perChar=0.07] 每个字的书写时长（秒，空格不算）
   * @param {number} [o.seed=1]
   * @returns {object} 带 stroke / text / circle / arrow / dashes / hatch / marker / at / wait 的链式对象；.items 是排好的笔画，.t 是下一笔的时间
   */
  T.script = function (o) {
    const u = o.u, z = o.zoom ?? 1;
    const st = { t: o.start ?? 0, seed: (o.seed ?? 1) * 97 };
    const speed = ((o.speed ?? 2800) * u) / z, gap = o.gap ?? 0.05, width = ((o.width ?? 3.6) * u) / z, perChar = o.perChar ?? 0.07;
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
      /** 把下一笔挪到时间 t */
      at(t) { st.t = t; return api; },
      /** 停一会儿再写 */
      wait(dt) { st.t += dt; return api; },
      /**
       * 一笔：pts 为折线或曲线控制点。
       * so: { color, width（屏幕像素）, curve, alpha, dur, speed（倍数）, gap, wobble, taper: [起笔, 收笔]（线宽的倍数） }
       */
      stroke(pts, so = {}) {
        const seed = ++st.seed, path = handPath(pts, so, u, seed);
        const w = so.width ? (so.width * u) / z : width;
        const dur = so.dur ?? wk.clamp(path.total / (speed * (so.speed ?? 1)), 0.05, 1.4);
        return push({ kind: 'ink', path, color: so.color || P.white, width: w, alpha: so.alpha ?? 1, taper: so.taper || [2.5, 6], seed }, dur, so.gap);
      },
      /** 手写字：so = { x, y（基线）, size, color, align, track, dur, gap } */
      text(str, so) {
        const chars = [...str];
        return push({ kind: 'text', str, chars, x: so.x, y: so.y, size: so.size, color: so.color || P.white, align: so.align || 'left', track: so.track ?? 0.04 }, so.dur ?? chars.filter((ch) => ch.trim()).length * perChar, so.gap);
      },
      /** 圈重点：一圈多一点、首尾错开的椭圆。so 同 stroke，另收 turns（圈数，缺省 1.12）、start（起笔角）、tilt（倾斜弧度）；画圈比直线快，speed 缺省 1.5 */
      circle(x, y, rx, ry, so = {}) {
        const r = wk.rng(st.seed + 7), turns = so.turns ?? 1.12, a0 = so.start ?? -2.2, tilt = so.tilt ?? 0, n = Math.max(24, Math.round(turns * 40)), pts = [];
        const ct = Math.cos(tilt), sn = Math.sin(tilt);
        for (let i = 0; i <= n; i++) {
          const a = a0 + (i / n) * turns * TAU, k = 1 + 0.045 * (i / n) + r.range(-0.006, 0.006);
          const px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k;
          pts.push([x + px * ct - py * sn, y + px * sn + py * ct]);
        }
        return api.stroke(pts, { ...so, curve: true, speed: so.speed ?? 1.5, taper: so.taper || [2, 4] });
      },
      /** 箭头：一根线，再一笔折出箭头（从一侧翼尖经过箭尖到另一侧）。so 另收 head（屏幕像素） */
      arrow(pts, so = {}) {
        api.stroke(pts, { ...so, gap: 0.03 });
        const [x, y] = pts[pts.length - 1], path = items[items.length - 1].path, q = path.pts[Math.max(0, path.pts.length - 6)];
        const a = Math.atan2(y - q[1], x - q[0]), h = ((so.head ?? 22) * u) / z;
        return api.stroke([[x - Math.cos(a - 0.45) * h, y - Math.sin(a - 0.45) * h], [x, y], [x - Math.cos(a + 0.45) * h, y - Math.sin(a + 0.45) * h]], { color: so.color, width: so.width, wobble: 0.2, gap: so.gap, speed: 0.6 });
      },
      /** 虚线：从 a 到 b 的 n 段短线，一段段很快地点出来。 */
      dashes(a, b, n, so = {}) {
        for (let i = 0; i < n; i++) {
          const k0 = i / n, k1 = (i + 0.55) / n;
          api.stroke([[wk.lerp(a[0], b[0], k0), wk.lerp(a[1], b[1], k0)], [wk.lerp(a[0], b[0], k1), wk.lerp(a[1], b[1], k1)]], { wobble: 0, ...so, gap: i < n - 1 ? 0.02 : so.gap, taper: [1, 1.5] });
        }
        return api;
      },
      /**
       * 排线阴影：在圆里背光的一半来回折线涂满（一笔写完）。
       * @param {number} cx @param {number} cy @param {number} r
       * @param {number} toward 光来的方向（弧度）；背向它的半边被涂
       * @param {object} [so] { spacing（屏幕像素）, angle, color, alpha, width }
       */
      hatch(cx, cy, r, toward, so = {}) {
        const sp = ((so.spacing ?? 11) * u) / z, ang = so.angle ?? 0.8, dx = Math.cos(ang), dy = Math.sin(ang), nx = -dy, ny = dx;
        const lx = Math.cos(toward), ly = Math.sin(toward), pts = [];
        let flip = false;
        for (let d = -r + sp * 0.5; d < r; d += sp) {
          const half = Math.sqrt(Math.max(0, r * r * 0.86 - d * d));
          if (half <= 0) continue;
          const mx = cx + nx * d, my = cy + ny * d;
          // 沿排线方向 t∈[-half, half]，只留背光一侧：(m + t·dir − c)·l ≤ −0.04r
          const dl = dx * lx + dy * ly, base = (mx - cx) * lx + (my - cy) * ly + 0.04 * r;
          let t0 = -half, t1 = half;
          if (Math.abs(dl) < 1e-6) { if (base > 0) continue; } else {
            const tc = -base / dl;
            if (dl > 0) t1 = Math.min(t1, tc); else t0 = Math.max(t0, tc);
          }
          if (t1 - t0 < sp * 0.5) continue;
          const A = [mx + dx * t0, my + dy * t0], B = [mx + dx * t1, my + dy * t1];
          pts.push(...(flip ? [B, A] : [A, B]));
          flip = !flip;
        }
        if (pts.length < 2) return api;
        return api.stroke(pts, { color: so.color, width: so.width ?? 2.2, alpha: so.alpha ?? 0.6, wobble: 0.3, speed: so.speed ?? 2, taper: [1, 2], gap: so.gap });
      },
      /** 荧光笔：半透明、等宽、平头的宽笔，压在线稿下面。so = { color, width（屏幕像素，缺省 24）, alpha（缺省 0.32） } */
      marker(pts, so = {}) {
        const path = C.smoothPath(pts, 2 * u);
        const dur = so.dur ?? wk.clamp(path.total / (speed * 0.8), 0.1, 1);
        return push({ kind: 'marker', path, color: so.color || P.yellow, width: ((so.width ?? 24) * u) / z, alpha: so.alpha ?? 0.32 }, dur, so.gap);
      },
    };
    return api;
  };

  // ───────────── 画笔画 ─────────────

  /** 截到弧长 end 的点列与弧长 */
  function cut(path, end) {
    const pts = path.pts, len = path.len, P0 = [], L0 = [];
    for (let i = 0; i < pts.length && len[i] <= end; i++) { P0.push(pts[i]); L0.push(len[i]); }
    const n = P0.length;
    if (n && n < pts.length && end > len[n - 1]) {
      const a = pts[n - 1], b = pts[n], k = (end - len[n - 1]) / (len[n] - len[n - 1] || 1);
      P0.push([wk.lerp(a[0], b[0], k), wk.lerp(a[1], b[1], k)]);
      L0.push(end);
    }
    return { P: P0, L: L0 };
  }

  /** 带轻微压感的一笔：起笔略细、收笔收尖、中间粗细只有极小起伏。 */
  function ink(g, it, k) {
    const total = it.path.total || 1, { P: pts, L } = cut(it.path, total * k);
    if (!pts.length) return null;
    const w = it.width / 2, a = Math.min(total * 0.2, it.width * it.taper[0]), b = Math.min(total * 0.35, it.width * it.taper[1]), nz = wk.noise(it.seed);
    const hw = L.map((l) => {
      const pin = 0.45 + 0.55 * wk.smoothstep(0, a, l), pout = 0.3 + 0.7 * wk.smoothstep(0, b, total - l);
      return w * pin * pout * (1 + 0.07 * nz.n1(l / (it.width * 14) + it.seed));
    });
    g.save();
    g.globalAlpha = it.alpha;
    g.fillStyle = it.color;
    if (pts.length < 2) {
      g.beginPath(); g.arc(pts[0][0], pts[0][1], hw[0], 0, TAU); g.fill(); g.restore();
      return pts[0];
    }
    const left = [], right = [];
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(pts.length - 1, i + 1)];
      let nx = -(p1[1] - p0[1]), ny = p1[0] - p0[0];
      const l = Math.hypot(nx, ny) || 1;
      nx /= l; ny /= l;
      left.push([pts[i][0] + nx * hw[i], pts[i][1] + ny * hw[i]]);
      right.push([pts[i][0] - nx * hw[i], pts[i][1] - ny * hw[i]]);
    }
    g.beginPath();
    left.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    for (let i = right.length - 1; i >= 0; i--) g.lineTo(right[i][0], right[i][1]);
    g.closePath();
    g.fill();
    const e = pts.length - 1;
    g.beginPath(); g.arc(pts[0][0], pts[0][1], hw[0], 0, TAU); g.fill();
    g.beginPath(); g.arc(pts[e][0], pts[e][1], hw[e], 0, TAU); g.fill();
    g.restore();
    return pts[e];
  }

  /** 荧光笔：等宽平头的半透明宽笔。 */
  function marker(g, it, k) {
    const { P: pts } = cut(it.path, (it.path.total || 1) * k);
    if (pts.length < 2) return null;
    g.save();
    g.globalAlpha = it.alpha;
    g.strokeStyle = it.color;
    g.lineWidth = it.width;
    g.lineCap = 'butt';
    g.lineJoin = 'round';
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    g.restore();
    return pts[pts.length - 1];
  }

  /** 量字（带缓存在笔画对象上；字体由管线先加载好） */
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

  /** 手写字：逐字从左往右写出；返回笔尖（在当前字的书写前沿，上下来回）。 */
  function text(g, it, k) {
    measureText(g, it);
    const n = it.chars.length, tr = it.track * it.size;
    let x = it._x0, tip = null;
    g.save();
    g.font = wk.font('Long Cang', Math.round(it.size));
    g.textBaseline = 'alphabetic';
    g.fillStyle = it.color;
    it.chars.forEach((ch, i) => {
      const kc = wk.clamp(k * n - i);
      if (kc > 0) {
        g.save();
        g.beginPath();
        g.rect(x - it.size * 0.1, it.y - it.size * 1.15, (it._ws[i] + it.size * 0.2) * kc, it.size * 1.6);
        g.clip();
        g.fillText(ch, x, it.y);
        g.restore();
        if (kc < 1) tip = [x + it._ws[i] * kc, it.y - it.size * (0.38 + 0.26 * Math.sin(kc * Math.PI * 5))];
      }
      x += it._ws[i] + tr;
    });
    g.restore();
    return tip || [x - tr, it.y - it.size * 0.3];
  }

  function ends(it) {
    if (it.kind === 'text') return [[it._x0, it.y - it.size * 0.5], [it._x0 + it._w, it.y - it.size * 0.3]];
    const p = it.path.pts;
    return [p[0], p[p.length - 1]];
  }

  /**
   * 按时间画出几组笔画，并算出笔尖光标。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {{cx:number, cy:number, zoom:number}} v
   * @param {{items:object[], t:number}[]} parts 每组笔画与它的时间（已写完的组给 t: Infinity）；光标跟着最后一组走
   * @param {{glow?:number}} [o] glow 发亮的强度（缺省 0.55）
   * @returns {{tip:number[]|null, color:string, down:boolean, alpha:number}} 光标（屏幕坐标）
   */
  T.render = function (ctx, s, v, parts, o = {}) {
    const layer = C.offscreen(s.W, s.H).ctx;
    ctx.save();
    T.view(ctx, s, v);
    layer.save();
    T.view(layer, s, v);
    const tips = new Map();
    for (const part of parts) {
      for (const it of part.items) {
        const k = it.t1 <= part.t ? 1 : wk.clamp((part.t - it.t0) / (it.t1 - it.t0 || 1));
        if (it.kind === 'text') measureText(layer, it);
        if (k <= 0) continue;
        const tip = it.kind === 'marker' ? marker(ctx, it, k) : it.kind === 'text' ? text(layer, it, k) : ink(layer, it, k);
        if (k < 1) tips.set(it, tip);
      }
    }
    layer.restore();
    ctx.restore();
    // 发亮：模糊的一层用 lighter 叠上去，再叠清晰的笔迹
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = o.glow ?? 0.55;
    ctx.filter = `blur(${4 * s.u}px)`;
    ctx.drawImage(layer.canvas, 0, 0);
    ctx.restore();
    ctx.drawImage(layer.canvas, 0, 0);
    return cursorOf(s, v, parts[parts.length - 1], tips);
  };

  /** 笔尖光标：写的时候在笔尖；两笔之间抬笔滑过去；开头前、结尾后淡入淡出。 */
  function cursorOf(s, v, part, tips) {
    const items = part.items, t = part.t, scr = (p) => T.toScreen(s, v, p);
    const none = { tip: null, color: items.length ? items[0].color : P.white, down: false, alpha: 0 };
    if (!items.length || !isFinite(t)) return none;
    for (const it of items) if (t >= it.t0 && t < it.t1 && tips.get(it)) return { tip: scr(tips.get(it)), color: it.color, down: true, alpha: 1 };
    let prev = null, next = null;
    for (const it of items) {
      if (it.t1 <= t && (!prev || it.t1 >= prev.t1)) prev = it;
      if (it.t0 > t && (!next || it.t0 < next.t0)) next = it;
    }
    if (prev && next && next.t0 - prev.t1 <= 0.8) {
      const k = wk.seg(t, prev.t1, next.t0, 'sineInOut'), a = ends(prev)[1], b = ends(next)[0];
      return { tip: scr([wk.lerp(a[0], b[0], k), wk.lerp(a[1], b[1], k) - Math.sin(k * Math.PI) * 14 * s.u / v.zoom]), color: next.color, down: false, alpha: 1 };
    }
    if (next && t > next.t0 - 0.35) return { tip: scr(ends(next)[0]), color: next.color, down: false, alpha: wk.seg(t, next.t0 - 0.35, next.t0 - 0.1) };
    if (prev && t < prev.t1 + 0.6) return { tip: scr(ends(prev)[1]), color: prev.color, down: false, alpha: 1 - wk.seg(t, prev.t1 + 0.2, prev.t1 + 0.6) };
    return { ...none, color: prev ? prev.color : none.color };
  }

  /**
   * 屏幕上的界面：工具条（五支笔，当前笔色带圈）、缩放比例、笔尖光标。每帧最后一句。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {{cx:number, cy:number, zoom:number}} v
   * @param {{tip:number[]|null, color:string, down:boolean, alpha:number}} info T.render 的返回值
   * @param {{toolbar?:boolean, zoomLabel?:boolean, color?:string}} [o] color 强制工具条的当前笔色
   */
  T.hud = function (ctx, s, v, info, o = {}) {
    const u = s.u, cur = o.color || info.color;
    if (o.toolbar !== false) toolbar(ctx, s, cur);
    if (o.zoomLabel !== false) {
      const label = `${Math.round(v.zoom * 100)}%`, x = s.W - 40 * u, y = 40 * u;
      ctx.save();
      ctx.font = wk.font('JetBrains Mono', Math.round(20 * u));
      const w = ctx.measureText('000%').width + 28 * u;
      ctx.fillStyle = P.ui;
      ctx.strokeStyle = P.uiLine;
      ctx.lineWidth = 1.5 * u;
      ctx.beginPath();
      ctx.roundRect(x - w, y, w, 38 * u, 19 * u);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = P.dim;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x - w / 2, y + 20 * u);
      ctx.restore();
    }
    T.cursor(ctx, s, info);
  };

  function toolbar(ctx, s, cur) {
    const u = s.u, n = T.inks.length, step = 50 * u, portrait = s.orientation === 'portrait';
    const len = step * n + 30 * u + 44 * u, thick = 58 * u;
    const x = portrait ? (s.W - len) / 2 : 26 * u, y = portrait ? s.H - 26 * u - thick : (s.H - len) / 2;
    ctx.save();
    ctx.fillStyle = P.ui;
    ctx.strokeStyle = P.uiLine;
    ctx.lineWidth = 1.5 * u;
    ctx.beginPath();
    portrait ? ctx.roundRect(x, y, len, thick, thick / 2) : ctx.roundRect(x, y, thick, len, thick / 2);
    ctx.fill();
    ctx.stroke();
    const at = (i) => (portrait ? [x + 22 * u + step * (i + 0.5), y + thick / 2] : [x + thick / 2, y + 22 * u + step * (i + 0.5)]);
    T.inks.forEach((name, i) => {
      const [cx, cy] = at(i);
      ctx.fillStyle = P[name];
      ctx.beginPath(); ctx.arc(cx, cy, 10.5 * u, 0, TAU); ctx.fill();
      if (P[name] === cur) {
        ctx.strokeStyle = P.white;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = 2.2 * u;
        ctx.beginPath(); ctx.arc(cx, cy, 16.5 * u, 0, TAU); ctx.stroke();
        ctx.globalAlpha = 1;
      }
    });
    // 分隔线下面一支笔的图标：细笔杆加笔尖
    const [ex, ey] = at(n - 0.15);
    const [px, py] = portrait ? [ex + 22 * u, ey] : [ex, ey + 22 * u];
    ctx.strokeStyle = P.uiLine;
    ctx.lineWidth = 1.5 * u;
    ctx.beginPath();
    portrait ? (ctx.moveTo(ex - 6 * u, y + 12 * u), ctx.lineTo(ex - 6 * u, y + thick - 12 * u)) : (ctx.moveTo(x + 12 * u, ey - 6 * u), ctx.lineTo(x + thick - 12 * u, ey - 6 * u));
    ctx.stroke();
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(portrait ? -Math.PI / 4 : Math.PI / 4);
    ctx.fillStyle = P.dim;
    ctx.fillRect(-3 * u, -13 * u, 6 * u, 17 * u);
    ctx.beginPath(); ctx.moveTo(-3 * u, 4 * u); ctx.lineTo(3 * u, 4 * u); ctx.lineTo(0, 11 * u); ctx.closePath();
    ctx.fillStyle = cur;
    ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  /** 笔尖光标：落笔时是一个发亮的实心小点加当前笔色的细圈；抬笔时只剩细圈。 */
  T.cursor = function (ctx, s, info) {
    if (!info || !info.tip || info.alpha <= 0) return;
    const u = s.u, [x, y] = info.tip;
    ctx.save();
    ctx.globalAlpha = info.alpha;
    ctx.shadowColor = C.rgba(info.color, 0.9);
    ctx.shadowBlur = 10 * u;
    ctx.strokeStyle = info.color;
    ctx.lineWidth = 2.4 * u;
    ctx.beginPath(); ctx.arc(x, y, (info.down ? 11 : 13) * u, 0, TAU); ctx.stroke();
    if (info.down) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(x, y, 4.6 * u, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };

  /** 量一行字的宽度（与 text 同字体与字距）。 */
  T.measure = function (ctx, str, size, track = 0.04) {
    ctx.save();
    ctx.font = wk.font('Long Cang', Math.round(size));
    const w = [...str].reduce((a, ch) => a + ctx.measureText(ch).width, 0) + track * size * ([...str].length - 1);
    ctx.restore();
    return w;
  };

  /** 圆 / 椭圆弧的点列（可旋转）。 */
  T.arc = function (cx, cy, rx, ry, a0, a1, rot = 0, n = 32) {
    const out = [], c = Math.cos(rot), sn = Math.sin(rot);
    for (let i = 0; i <= n; i++) {
      const a = a0 + ((a1 - a0) * i) / n, px = Math.cos(a) * rx, py = Math.sin(a) * ry;
      out.push([cx + px * c - py * sn, cy + px * sn + py * c]);
    }
    return out;
  };
})();
