/* 木刻版画 · 风格积木 —— 挂在 wk.woodcut 下。依赖 wk.c2d。
 * 黑白木刻的画面：一块版先是整片的黑，刀在上面一下一下挖出白——刀痕两头尖、中间宽，
 * 顺着形体的走向成排排开，宽的地方亮、窄的地方暗；没挖的地方印出来就是黑。
 * 墨印在米白纸上有印压不匀的空点和透出来的木纹。全片最多再套印一块朱红。
 * 用法：一版墨画在一张离屏层上（黑块、刀痕都在 draw(g) 里），画完统一加印痕再印到纸上：
 *   wk.woodcut.paper(ctx, s);
 *   wk.woodcut.print(ctx, s, { view }, (g) => {
 *     wk.woodcut.block(g, poly);                                  // 黑块
 *     wk.woodcut.knife(g, null, (k) => k.all(cuts, progress));    // 排刀，一刀刀出现
 *   });
 * 长度都已乘 s.u；随机只来自 seed。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const K = (wk.woodcut = {});

  /** 纸、墨、朱红（STYLE.md「2. 色彩」） */
  K.palette = { paper: '#EFE7D6', ink: '#1B1815', red: '#C4351F' };
  const P = K.palette;
  const TAU = Math.PI * 2;

  /** 米白纸（缓存）：纤维、细颗粒、四边略暗。每帧第一句。 */
  K.paper = function (ctx, s) {
    const img = C.cached(`wc-paper:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.drawImage(C.paper(w, h, { color: P.paper, seed: 21, fibers: 420, grain: 0.05, mottle: 0.02 }), 0, 0);
      const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.hypot(w, h) * 0.62);
      v.addColorStop(0, 'rgba(90,70,40,0)');
      v.addColorStop(1, 'rgba(90,70,40,0.10)');
      g.fillStyle = v;
      g.fillRect(0, 0, w, h);
    });
    ctx.drawImage(img, 0, 0);
  };

  /** 取景：以画内点 (cx, cy) 为中心放大 zoom 倍。返回作用在 g 上的变换函数。 */
  K.view = function (s, v) {
    return (g) => { g.translate(s.W / 2, s.H / 2); g.scale(v.zoom, v.zoom); g.translate(-v.cx, -v.cy); };
  };
  /** 两个取景之间插值（倍数按对数插值）。 */
  K.blendView = function (a, b, k) {
    return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
  };

  // 印痕（缓存，两倍分辨率，推近时不糊）：透底的木纹 + 印压不匀的空点。白色的 alpha 表示"没吃上墨"。
  function wear(s, seed) {
    const sc = 2;
    return C.cached(`wc-wear:${s.W}x${s.H}:${seed}`, s.W * sc, s.H * sc, (g, w, h) => {
      const r = wk.rng(seed), n = wk.noise(seed), u = s.u * sc;
      g.strokeStyle = '#fff';
      g.fillStyle = '#fff';
      g.lineCap = 'round';
      // 木纹：横向的长波纹，断断续续
      for (let i = 0; i < 170; i++) {
        const y0 = r() * h, amp = r.range(4, 16) * u, ph = r() * 100;
        g.lineWidth = r.range(0.5, 1.5) * u;
        g.globalAlpha = r.range(0.25, 0.6);
        let x = r.range(-0.2, 0.6) * w;
        const x1 = x + r.range(0.25, 0.9) * w;
        g.beginPath();
        g.moveTo(x, y0 + n.n1(x / (260 * u) + ph) * amp);
        for (; x < x1; x += 36 * u) g.lineTo(x, y0 + n.n1(x / (260 * u) + ph) * amp);
        g.stroke();
      }
      // 空点：低频噪声高的地方（压得轻）更密
      for (let i = 0; i < 26000; i++) {
        const x = r() * w, y = r() * h;
        const v = n.fbm2(x / (w * 0.16), y / (w * 0.16), 3);
        if (r() > 0.1 + Math.max(0, v) * 1.1) continue;
        g.globalAlpha = r.range(0.35, 0.95);
        g.fillRect(x, y, r.range(1, 3.4) * u, r.range(1, 2.6) * u);
      }
    });
  }

  // 拓印轨迹：马连在纸背来回蹭过的一串圆，q 0..1 为蹭到哪里
  function rubPath(s, q) {
    const rows = s.orientation === 'portrait' ? 7 : 5, R = (s.H / rows) * 0.78, per = 22;
    const p = new Path2D();
    const n = Math.floor(wk.clamp(q) * rows * per);
    for (let i = 0; i <= n; i++) {
      const row = Math.min(rows - 1, Math.floor(i / per)), f = (i - row * per) / per;
      const x = (row % 2 ? 1 - f : f) * (s.W + R) - R * 0.5;
      const y = ((row + 0.5) / rows) * s.H + Math.sin(i * 1.7) * R * 0.14;
      p.moveTo(x + R, y);
      p.arc(x, y, R * (0.92 + 0.08 * Math.sin(i * 2.3)), 0, TAU);
    }
    return p;
  }

  /**
   * 换版：新的一张纸盖上来，马连蹭到哪里、新画面印到哪里。draw() 里照常画新的一帧（纸 + 各版墨），只落在蹭过的地方。
   * 先把旧画面完整画好，再调用它。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,orientation:string}} s
   * @param {number} q 0..1 蹭到哪里；≥ 1 时整张都是新画面
   * @param {()=>void} draw
   */
  K.lay = function (ctx, s, q, draw) {
    if (q <= 0) return;
    ctx.save();
    if (q < 1) ctx.clip(rubPath(s, q * 1.02));
    draw();
    ctx.restore();
  };

  /**
   * 印一版墨：draw(g) 在离屏层上画黑块与刀痕（只取形），整层染成 color，加上木纹与空点，印到 ctx。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{view?:(g:CanvasRenderingContext2D)=>void, color?:string, rub?:number, wear?:number, seed?:number}} o
   *   view 取景变换；rub 0..1 拓印进度（马连在纸背来回蹭过的地方才印上），缺省 1；wear 印痕强度 0..1
   * @param {(g:CanvasRenderingContext2D)=>void} draw
   */
  K.print = function (ctx, s, o, draw) {
    const rub = wk.clamp(o.rub ?? 1);
    if (rub <= 0) return;
    const l = C.offscreen(s.W, s.H), g = l.ctx;
    g.save();
    if (o.view) o.view(g);
    g.fillStyle = '#000';
    g.strokeStyle = '#000';
    g.lineJoin = 'bevel';
    draw(g);
    g.globalCompositeOperation = 'destination-out';
    g.globalAlpha = o.wear ?? 1;
    g.drawImage(wear(s, o.seed ?? 3), 0, 0, s.W, s.H);
    g.restore();
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = o.color || P.ink;
    g.fillRect(0, 0, s.W, s.H);
    ctx.save();
    if (rub < 1) ctx.clip(rubPath(s, rub * 1.02));
    ctx.drawImage(l.canvas, 0, 0);
    ctx.restore();
  };

  // ───────────────────────── 黑块与轮廓 ─────────────────────────

  function trace(g, pts) {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
  }

  /** 黑块：一个多边形整片留黑（刀没挖的地方）。 */
  K.block = function (g, pts) {
    g.globalCompositeOperation = 'source-over';
    trace(g, pts);
    g.fill();
  };

  /** 留白：把一个多边形整片挖掉（露出纸）。 */
  K.clear = function (g, pts) {
    g.save();
    g.globalCompositeOperation = 'destination-out';
    trace(g, pts);
    g.fill();
    g.restore();
  };

  /**
   * 形体：先沿外形挖一圈白边（让黑的形从黑的底上分出来），再整片留黑。
   * @param {CanvasRenderingContext2D} g
   * @param {number[][][]} polys 一组多边形（同一个形体的各部分）
   * @param {number} halo 白边宽度（像素），0 为不挖
   */
  K.figure = function (g, polys, halo) {
    g.save();
    if (halo > 0) {
      g.globalCompositeOperation = 'destination-out';
      g.lineWidth = halo * 2;
      g.lineJoin = 'round';
      for (const p of polys) { trace(g, p); g.stroke(); }
    }
    g.globalCompositeOperation = 'source-over';
    for (const p of polys) { trace(g, p); g.fill(); }
    g.restore();
  };

  /** 把折线加粗成多边形（犁辕、绳、枝干这类细长的黑形），w0 → w1 为两端宽度。 */
  K.limb = function (pts, w0, w1 = w0) {
    const L = [], R = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d;
      const w = wk.lerp(w0, w1, n > 1 ? i / (n - 1) : 0) / 2;
      L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]);
      R.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
    }
    return [...L, ...R.reverse()];
  };

  // ───────────────────────── 刀痕 ─────────────────────────

  // 一刀：从 (x0,y0) 入刀、到 (x1,y1) 出刀的楔形（入刀后约三分之一处最宽，两头尖），k 为这一刀走了多少
  function wedge(g, x0, y0, x1, y1, w, k) {
    if (k <= 0 || w <= 0) return;
    const ex = x0 + (x1 - x0) * k, ey = y0 + (y1 - y0) * k;
    const dx = ex - x0, dy = ey - y0, d = Math.hypot(dx, dy);
    if (d < 0.5) return;
    const nx = (-dy / d) * w * 0.5, ny = (dx / d) * w * 0.5, mx = x0 + dx * 0.34, my = y0 + dy * 0.34;
    g.moveTo(x0, y0);
    g.lineTo(mx + nx, my + ny);
    g.lineTo(ex, ey);
    g.lineTo(mx - nx, my - ny);
    g.closePath();
  }
  // 一道弯刀：沿折线走的楔形带
  function ribbon(g, pts, w, k) {
    if (k <= 0 || w <= 0 || pts.length < 2) return;
    const n = pts.length, m = Math.max(2, Math.ceil((n - 1) * k) + 1), L = [], R = [];
    for (let i = 0; i < m; i++) {
      const q = Math.min(i, (n - 1) * k), i0 = Math.min(n - 2, Math.floor(q)), f = q - i0;
      const a = pts[i0], b = pts[i0 + 1], x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f;
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = q / ((n - 1) * k);
      const ww = w * 0.5 * Math.min(1, u / 0.3, (1 - u) / 0.55);
      L.push([x - ((b[1] - a[1]) / d) * ww, y + ((b[0] - a[0]) / d) * ww]);
      R.push([x + ((b[1] - a[1]) / d) * ww, y - ((b[0] - a[0]) / d) * ww]);
    }
    g.moveTo(L[0][0], L[0][1]);
    for (let i = 1; i < m; i++) g.lineTo(L[i][0], L[i][1]);
    for (let i = m - 2; i >= 0; i--) g.lineTo(R[i][0], R[i][1]);
    g.closePath();
  }

  function marks(g, clip, op, fn) {
    g.save();
    if (clip) { trace(g, clip); g.clip(); }
    g.globalCompositeOperation = op;
    g.beginPath();
    fn({
      /** 一刀直的 */
      cut: (x0, y0, x1, y1, w, k = 1) => wedge(g, x0, y0, x1, y1, w, k),
      /** 一道弯的（沿折线） */
      curve: (pts, w, k = 1) => ribbon(g, pts, w, k),
      /** 一组排刀按进度 p 一刀刀出现（wk.woodcut.rows / along 的返回值） */
      all: (cuts, p = 1) => {
        const n = cuts.length, tail = Math.max(4, n * 0.05), f = wk.clamp(p) * (n + tail);
        for (let i = 0; i < n && i < f; i++) {
          const c = cuts[i];
          wedge(g, c[0], c[1], c[2], c[3], c[4], wk.clamp((f - i) / tail));
        }
      },
    });
    g.fill();
    g.restore();
  }

  /**
   * 下刀：fn(k) 里用 k.cut / k.curve / k.all 挖出白痕（一次调用合成一条路径，一次填充）。
   * @param {CanvasRenderingContext2D} g
   * @param {number[][]|null} clip 只在这个多边形内下刀（形体里的刀痕不出界）
   * @param {(k:{cut:Function, curve:Function, all:Function})=>void} fn
   */
  K.knife = function (g, clip, fn) { marks(g, clip, 'destination-out', fn); };

  /** 留线：与 knife 同样的楔形，但印成黑（飞鸟、草茎、云线这类细的黑痕）。 */
  K.ink = function (g, clip, fn) { marks(g, clip, 'source-over', fn); };

  /**
   * 排刀：在矩形范围里一行行排开的刀痕。返回 [x0, y0, x1, y1, w][]，交给 k.all。
   * @param {object} o
   * @param {number} o.x @param {number} o.y @param {number} o.w @param {number} o.h 范围
   * @param {number} [o.angle=0]     行的方向（弧度）
   * @param {number} o.spacing       行距
   * @param {number[]} o.len         刀痕长度范围 [短, 长]
   * @param {number[]} [o.gap]       同一行两刀之间的间隔范围，默认 [0.1, 0.4] × 行距
   * @param {number|((x:number,y:number)=>number)} o.width 刀痕宽度；函数时按刀痕中点取值（越宽越亮），< 0.6 的不刻
   * @param {(x:number,y:number)=>number} [o.dir] 每一刀自己的方向（顺着形体走），缺省同 angle
   * @param {(x:number,y:number)=>boolean} [o.inside] 只保留中点在形内的
   * @param {number} [o.jitter=0.25] 位置与角度的抖动
   * @param {boolean} [o.reverse]    行序倒过来（刻的先后）
   * @param {number} [o.seed=1]
   * @returns {number[][]}
   */
  K.rows = function (o) {
    const r = wk.rng(o.seed ?? 1), a = o.angle ?? 0, ca = Math.cos(a), sa = Math.sin(a), jit = o.jitter ?? 0.25;
    const cx = o.x + o.w / 2, cy = o.y + o.h / 2, R = Math.hypot(o.w, o.h) / 2;
    const gap = o.gap || [o.spacing * 0.1, o.spacing * 0.4];
    const out = [];
    let row = 0;
    for (let v = -R; v <= R; v += o.spacing, row++) {
      let uu = -R - r() * o.len[1];
      while (uu < R) {
        const L = r.range(o.len[0], o.len[1]), um = uu + L / 2, vv = v + r.range(-1, 1) * jit * o.spacing * 0.5;
        const mx = cx + um * ca - vv * sa, my = cy + um * sa + vv * ca;
        uu += L + r.range(gap[0], gap[1]);
        if (mx < o.x || mx > o.x + o.w || my < o.y || my > o.y + o.h) continue;
        if (o.inside && !o.inside(mx, my)) continue;
        const w = typeof o.width === 'function' ? o.width(mx, my) : o.width;
        if (w < 0.6) continue;
        const d = (o.dir ? o.dir(mx, my) : a) + r.range(-1, 1) * jit * 0.2, flip = row % 2 ? -1 : 1;
        const hx = (Math.cos(d) * L) / 2 * flip, hy = (Math.sin(d) * L) / 2 * flip;
        out.push([mx - hx, my - hy, mx + hx, my + hy, w * r.range(0.8, 1.15)]);
      }
    }
    return o.reverse ? out.reverse() : out;
  };

  /**
   * 沿线排刀：从一条线（山脊、背脊、帽檐）上一刀刀向同一侧斜着刻下去，远离线的一头收尖。
   * @param {number[][]} line 折线
   * @param {object} o
   * @param {number} o.spacing 相邻两刀沿线的距离
   * @param {number[]} o.len   刀痕长度范围
   * @param {number|((x:number,y:number,slope:number)=>number)} o.width 宽度；slope 为这一段线的倾角（弧度）
   * @param {number|((x:number,y:number,slope:number)=>number)} o.angle 刀的方向（弧度）
   * @param {number} [o.offset=0] 入刀点离线多远（沿刀的方向）
   * @param {number} [o.seed=1]
   * @returns {number[][]}
   */
  K.along = function (line, o) {
    const r = wk.rng(o.seed ?? 1), out = [];
    let q = 0;
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1], [bx, by] = line[i], d = Math.hypot(bx - ax, by - ay), slope = Math.atan2(by - ay, bx - ax);
      for (; q < d; q += o.spacing) {
        const x = ax + ((bx - ax) * q) / d, y = ay + ((by - ay) * q) / d;
        const w = typeof o.width === 'function' ? o.width(x, y, slope) : o.width;
        if (w < 0.6) continue;
        const an = (typeof o.angle === 'function' ? o.angle(x, y, slope) : o.angle) + r.range(-0.08, 0.08);
        const L = r.range(o.len[0], o.len[1]), off = o.offset ?? 0;
        const sx = x + Math.cos(an) * off, sy = y + Math.sin(an) * off;
        out.push([sx, sy, sx + Math.cos(an) * L, sy + Math.sin(an) * L, w * r.range(0.8, 1.15)]);
      }
      q -= d;
    }
    return out;
  };

  // ───────────────────────── 版框、红日、刻字 ─────────────────────────

  /** 版框：画面四周一圈粗黑线（刻版留下的边），边缘略有起伏。x, y, w, h 为框的外沿。 */
  K.frame = function (g, x, y, w, h, t, seed = 5) {
    const r = wk.rng(seed), j = () => r.range(-0.18, 0.18) * t;
    g.save();
    g.globalCompositeOperation = 'source-over';
    g.beginPath();
    g.moveTo(x + j(), y + j()); g.lineTo(x + w * 0.5, y + j()); g.lineTo(x + w + j(), y + j());
    g.lineTo(x + w + j(), y + h * 0.5); g.lineTo(x + w + j(), y + h + j());
    g.lineTo(x + w * 0.5, y + h + j()); g.lineTo(x + j(), y + h + j()); g.lineTo(x + j(), y + h * 0.5);
    g.closePath();
    g.moveTo(x + t + j(), y + t + j()); g.lineTo(x + t + j(), y + h - t + j()); g.lineTo(x + w - t + j(), y + h - t + j()); g.lineTo(x + w - t + j(), y + t + j());
    g.closePath();
    g.fill('evenodd');
    g.restore();
  };

  /** 刻出来的圆（红日）：多边形的圆，边上有几处刀口。返回点列，交给 block。 */
  K.disc = function (cx, cy, R, seed = 9) {
    const r = wk.rng(seed), pts = [];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * TAU;
      const rr = R * (1 + r.range(-0.018, 0.018));
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    return pts;
  };

  /**
   * 刻字：一块竖长的黑牌，字是挖出来的白（阴刻），自上而下一个个刻出。
   * @param {CanvasRenderingContext2D} g
   * @param {string} text
   * @param {{x:number, y:number, size:number, progress?:number, u:number}} o (x, y) 为黑牌左上角
   */
  K.title = function (g, text, o) {
    const chars = [...text], pad = o.size * 0.28, w = o.size + pad * 2, h = chars.length * o.size * 1.12 + pad * 1.6;
    const p = wk.clamp(o.progress ?? 1);
    if (p <= 0) return;
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.lineWidth = 9 * o.u;
    g.strokeRect(o.x, o.y, w, h);
    g.globalCompositeOperation = 'source-over';
    g.fillRect(o.x, o.y, w, h);
    g.globalCompositeOperation = 'destination-out';
    g.font = wk.font('Noto Sans SC', Math.round(o.size), '900');
    g.textAlign = 'center';
    g.textBaseline = 'top';
    chars.forEach((ch, i) => {
      const k = wk.stagger(p, i, chars.length, 0.15, 1, 0.3);
      if (k <= 0) return;
      const cy = o.y + pad * 0.8 + i * o.size * 1.12;
      g.save();
      g.beginPath();
      g.rect(o.x, cy - o.size * 0.1, w, o.size * 1.25 * k);
      g.clip();
      g.fillText(ch, o.x + w / 2, cy);
      g.restore();
    });
    g.restore();
  };
})();
