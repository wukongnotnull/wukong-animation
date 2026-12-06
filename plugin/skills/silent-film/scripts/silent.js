/* 黑白默片 · 风格积木 —— 挂在 wk.silent 下。依赖 wk.c2d、wk.post（film-post）。
 * 默片的画面：黑白、颗粒、划痕、明暗闪烁、片门抖动；场景像舞台布景，人物是剪影般的简单造型；
 * 没有声音对白，靠字幕卡（黑底白字、花边框）交代；镜头开合用圈入圈出。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const S = (wk.silent = {});
  const TAU = Math.PI * 2;

  /** 灰阶（STYLE.md「2. 色彩」） */
  S.palette = { black: '#141414', dark: '#3A3A3A', road: '#6A6A6A', mid: '#7A7A7A', far: '#939393', pave: '#A8A8A8', light: '#BDBDBD', white: '#ECECEC', sky: '#D6D6D6' };
  const P = S.palette;

  /** 砖缝：在一块墙面上画错缝的横竖细线。 */
  function bricks(g, x, y, w, h, u, alpha) {
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.strokeStyle = `rgba(0,0,0,${alpha})`;
    g.lineWidth = 1.5 * u;
    g.beginPath();
    for (let j = 0, yy = y; yy < y + h; yy += 22 * u, j++) {
      g.moveTo(x, yy); g.lineTo(x + w, yy);
      for (let xx = x + (j % 2 ? 28 : 0) * u; xx < x + w; xx += 56 * u) { g.moveTo(xx, yy); g.lineTo(xx, yy + 22 * u); }
    }
    g.stroke();
    g.restore();
  }

  /**
   * 街景布景（缓存）：天空、远楼、左边的帽子店（招牌、雨篷、橱窗、门）、右边的砖楼、路灯、人行道与石块路。
   * 像舞台上画出来的平面布景。人物脚底站在 0.86 × 高的路面上。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   */
  S.street = function (ctx, s) {
    const img = wk.c2d.cached(`silent-street:2:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const u = s.u, r = wk.rng(4), base = h * 0.66;
      const sky = g.createLinearGradient(0, 0, 0, base);
      sky.addColorStop(0, P.light);
      sky.addColorStop(1, P.white);
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      // 远楼：一排高低不同的楼，带檐口和成排的窗
      for (let x = -20 * u; x < w;) {
        const bw = r.range(120, 200) * u, bh = r.range(0.22, 0.42) * h;
        g.fillStyle = r() < 0.5 ? P.far : '#A2A2A2';
        g.fillRect(x, base - bh, bw, bh);
        g.fillStyle = P.mid;
        g.fillRect(x - 4 * u, base - bh, bw + 8 * u, 8 * u);
        for (let c = 0; c < Math.floor((bw - 20 * u) / (40 * u)); c++) for (let k = 0; k < Math.floor((bh - 30 * u) / (58 * u)); k++) g.fillRect(x + 18 * u + c * 40 * u, base - bh + 28 * u + k * 58 * u, 18 * u, 32 * u);
        x += bw + r.range(0, 16) * u;
      }
      // 右边的砖楼
      const bx = 0.57 * w, bt = 0.08 * h;
      g.fillStyle = P.mid;
      g.fillRect(bx, bt, w - bx, base - bt);
      bricks(g, bx, bt, w - bx, base - bt, u, 0.16);
      g.fillStyle = P.dark;
      g.fillRect(bx - 14 * u, bt - 20 * u, w - bx + 14 * u, 26 * u);
      g.fillRect(bx, base - 26 * u, w - bx, 26 * u);
      for (let k = 0; k < 2; k++) for (let c = 0; c < 4; c++) {
        const wx = bx + (0.1 + c * 0.235) * (w - bx), wy = bt + (60 + k * 250) * u, ww = 96 * u, wh = 170 * u;
        g.fillStyle = P.light; g.fillRect(wx - 10 * u, wy - 10 * u, ww + 20 * u, wh + 20 * u);
        g.fillStyle = P.dark; g.fillRect(wx, wy, ww, wh);
        g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.moveTo(wx, wy + wh * 0.5); g.lineTo(wx + ww * 0.6, wy); g.lineTo(wx + ww, wy); g.lineTo(wx, wy + wh * 0.9); g.closePath(); g.fill();
        g.fillStyle = P.light; g.fillRect(wx + ww / 2 - 3 * u, wy, 6 * u, wh); g.fillRect(wx, wy + wh * 0.45, ww, 6 * u);
        g.fillRect(wx - 18 * u, wy + wh + 10 * u, ww + 36 * u, 10 * u);
      }
      // 左边的帽子店
      const sx = 0.04 * w, sw = 0.37 * w, st = 0.17 * h;
      g.fillStyle = P.light;
      g.fillRect(sx, st, sw, base - st);
      bricks(g, sx, st, sw, base - st, u, 0.1);
      g.fillStyle = P.dark;
      g.fillRect(sx - 14 * u, st - 20 * u, sw + 28 * u, 26 * u);
      g.fillStyle = P.black;
      g.fillRect(sx + 0.08 * sw, st + 30 * u, 0.84 * sw, 76 * u);
      g.strokeStyle = P.white; g.lineWidth = 2 * u;
      g.strokeRect(sx + 0.08 * sw + 7 * u, st + 37 * u, 0.84 * sw - 14 * u, 62 * u);
      g.fillStyle = P.white;
      g.font = wk.font('ZCOOL XiaoWei', Math.round(46 * u));
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('帽　子　店', sx + sw / 2, st + 69 * u);
      const wx = sx + 0.07 * sw, wy = st + 176 * u, ww = 0.52 * sw, wh = base - wy - 44 * u;
      g.fillStyle = P.dark; g.fillRect(wx - 10 * u, wy - 10 * u, ww + 20 * u, wh + 20 * u);
      g.fillStyle = '#9C9C9C'; g.fillRect(wx, wy, ww, wh);
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(wx, wy + wh * 0.7); g.lineTo(wx + ww * 0.35, wy); g.lineTo(wx + ww * 0.55, wy); g.lineTo(wx, wy + wh); g.closePath(); g.fill();
      for (let i = 0; i < 3; i++) {
        const cx = wx + ww * (0.2 + 0.3 * i), top = wy + wh * (i === 1 ? 0.42 : 0.56);
        g.fillStyle = P.dark; g.fillRect(cx - 3 * u, top, 6 * u, wy + wh - top); g.fillRect(cx - 22 * u, wy + wh - 8 * u, 44 * u, 8 * u);
        S.hat(g, cx, top, 40 * u, 0);
      }
      for (let i = 0; i < 9; i++) { g.fillStyle = i % 2 ? P.dark : P.white; g.beginPath(); g.moveTo(wx - 10 * u + (i * (ww + 20 * u)) / 9, wy - 52 * u); g.lineTo(wx - 10 * u + ((i + 1) * (ww + 20 * u)) / 9, wy - 52 * u); g.lineTo(wx - 26 * u + ((i + 1) * (ww + 52 * u)) / 9, wy - 6 * u); g.lineTo(wx - 26 * u + (i * (ww + 52 * u)) / 9, wy - 6 * u); g.closePath(); g.fill(); }
      const dx = sx + 0.7 * sw, dw = 0.2 * sw;
      g.fillStyle = P.dark; g.fillRect(dx - 10 * u, wy - 62 * u, dw + 20 * u, base - wy + 62 * u);
      g.fillStyle = P.black; g.fillRect(dx, wy - 52 * u, dw, base - wy + 52 * u);
      g.fillStyle = '#9C9C9C'; g.fillRect(dx + 16 * u, wy - 36 * u, dw - 32 * u, (base - wy) * 0.5);
      g.fillStyle = P.white; g.beginPath(); g.arc(dx + dw - 18 * u, wy + (base - wy) * 0.55, 6 * u, 0, TAU); g.fill();
      g.fillStyle = P.dark; g.fillRect(sx, base - 20 * u, sw, 20 * u);
      // 人行道与石块路
      g.fillStyle = P.pave; g.fillRect(0, base, w, h * 0.07);
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2 * u;
      for (let x = 30 * u; x < w; x += 150 * u) { g.beginPath(); g.moveTo(x, base); g.lineTo(x - 22 * u, base + h * 0.07); g.stroke(); }
      g.fillStyle = P.dark; g.fillRect(0, base + h * 0.07, w, 10 * u);
      g.fillStyle = P.road; g.fillRect(0, base + h * 0.07 + 10 * u, w, h);
      g.strokeStyle = 'rgba(0,0,0,0.28)';
      for (let j = 0, y = base + h * 0.07 + 10 * u; y < h; j++) {
        const rh = (30 + j * 9) * u, cw = (80 + j * 22) * u;
        g.beginPath(); g.moveTo(0, y + rh); g.lineTo(w, y + rh);
        for (let x = -(j % 2) * cw / 2; x < w; x += cw) { g.moveTo(x, y); g.lineTo(x, y + rh); }
        g.stroke();
        g.fillStyle = 'rgba(255,255,255,0.07)';
        for (let x = -(j % 2) * cw / 2; x < w; x += cw) g.fillRect(x + 6 * u, y + 5 * u, cw - 12 * u, rh * 0.3);
        y += rh;
      }
      // 路灯：底座、灯柱、横臂、玻璃灯罩
      const lx = 0.78 * w, lt = 0.2 * h;
      g.fillStyle = P.black;
      g.fillRect(lx - 16 * u, base + h * 0.07 - 26 * u, 42 * u, 30 * u);
      g.fillRect(lx - 8 * u, base + h * 0.07 - 50 * u, 26 * u, 26 * u);
      g.fillRect(lx, lt, 10 * u, base + h * 0.07 - lt - 40 * u);
      g.fillRect(lx - 34 * u, lt + 60 * u, 78 * u, 6 * u);
      g.beginPath(); g.moveTo(lx - 26 * u, lt); g.lineTo(lx + 36 * u, lt); g.lineTo(lx + 24 * u, lt - 16 * u); g.lineTo(lx - 14 * u, lt - 16 * u); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(lx - 22 * u, lt - 84 * u); g.lineTo(lx + 32 * u, lt - 84 * u); g.lineTo(lx + 5 * u, lt - 112 * u); g.closePath(); g.fill();
      g.fillStyle = P.white;
      g.beginPath(); g.moveTo(lx - 18 * u, lt - 82 * u); g.lineTo(lx + 28 * u, lt - 82 * u); g.lineTo(lx + 20 * u, lt - 18 * u); g.lineTo(lx - 10 * u, lt - 18 * u); g.closePath(); g.fill();
      g.strokeStyle = P.black; g.lineWidth = 4 * u; g.stroke();
      g.beginPath(); g.moveTo(lx + 5 * u, lt - 82 * u); g.lineTo(lx + 5 * u, lt - 18 * u); g.stroke();
    });
    ctx.drawImage(img, 0, 0);
  };

  /** 石块地面（缓存）：俯看的一片石块路，特写镜头的底。 */
  S.cobbles = function (ctx, s) {
    const img = wk.c2d.cached(`silent-cobbles:2:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const u = s.u, r = wk.rng(9);
      g.fillStyle = P.dark;
      g.fillRect(0, 0, w, h);
      // 圆角的卵石错落排开，大小和位置都有出入，不排成砖墙那样的整齐错缝
      for (let j = 0, y = -20 * u; y < h + 40 * u; j++, y += 62 * u) for (let x = -(j % 2) * 44 * u - 20 * u; x < w + 40 * u; x += 88 * u) {
        const sw = r.range(64, 82) * u, sh = r.range(44, 56) * u, cx = x + r.range(-7, 7) * u, cy = y + r.range(-6, 6) * u, rot = r.range(-0.18, 0.18);
        g.save();
        g.translate(cx, cy); g.rotate(rot);
        g.fillStyle = ['#5E5E5E', '#676767', '#585858', '#707070'][Math.floor(r() * 4)];
        g.beginPath(); g.ellipse(0, 0, sw / 2, sh / 2, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.1)';
        g.beginPath(); g.ellipse(-sw * 0.08, -sh * 0.18, sw * 0.3, sh * 0.16, 0, 0, TAU); g.fill();
        g.restore();
      }
    });
    ctx.drawImage(img, 0, 0);
  };

  /**
   * 水洼：映着天光的浅色椭圆，带深色的边和几道反光。
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} cx @param {number} cy @param {number} rx @param {number} ry @param {number} u
   */
  S.puddle = function (ctx, cx, cy, rx, ry, u) {
    ctx.save();
    ctx.fillStyle = P.black;
    ctx.beginPath(); ctx.ellipse(cx, cy + 6 * u, rx * 1.03, ry * 1.08, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = P.pave;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
    for (const [dx, dy, l] of [[-0.5, -0.3, 0.3], [0.2, 0.35, 0.4], [0.45, -0.15, 0.2]]) { ctx.beginPath(); ctx.moveTo(cx + dx * rx, cy + dy * ry); ctx.lineTo(cx + (dx + l) * rx, cy + dy * ry); ctx.stroke(); }
    ctx.restore();
  };

  /**
   * 绅士：圆顶礼帽、燕尾外套、白衬衫、小胡子、手杖，面朝右。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, h:number, walk?:number, hat?:boolean, lean?:number, flip?:boolean, reach?:number, u:number}} o
   *   (x, y) 为脚底中点；walk 为步态相位（0..1 循环，不给则站定）；hat 为帽子是否还在头上；reach 0..1 前臂向前上方伸出（追、够）
   */
  S.gent = function (ctx, o) {
    const H = o.h, ph = (o.walk ?? 0) * TAU, stride = o.walk === undefined ? 0 : 1, reach = wk.clamp(o.reach ?? 0);
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.flip) ctx.scale(-1, 1);
    ctx.rotate(o.lean ?? 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const hip = -0.46 * H;
    const leg = (k, color) => {
      const a = Math.sin(ph + k) * 0.42 * stride, bend = Math.max(0, Math.cos(ph + k)) * 0.6 * stride;
      const kx = Math.sin(a) * 0.23 * H, ky = hip + Math.cos(a) * 0.23 * H, fx = kx + Math.sin(a - bend) * 0.23 * H, fy = ky + Math.cos(a - bend) * 0.23 * H;
      ctx.strokeStyle = color; ctx.lineWidth = 0.062 * H;
      ctx.beginPath(); ctx.moveTo(0, hip); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy - 0.02 * H); ctx.stroke();
      ctx.fillStyle = P.black;
      ctx.beginPath(); ctx.ellipse(fx + 0.035 * H, fy - 0.02 * H, 0.062 * H, 0.024 * H, -bend * 0.6, 0, TAU); ctx.fill();
    };
    // 后腿、后臂
    leg(Math.PI, P.dark);
    const ba = -Math.sin(ph) * 0.5 * stride - 0.1;
    ctx.strokeStyle = P.dark; ctx.lineWidth = 0.055 * H;
    ctx.beginPath(); ctx.moveTo(-0.06 * H, -0.78 * H); ctx.lineTo(-0.06 * H + Math.sin(ba) * 0.28 * H, -0.78 * H + Math.cos(ba) * 0.28 * H); ctx.stroke();
    leg(0, P.black);
    // 燕尾外套、白衬衫、领结
    ctx.fillStyle = P.black;
    ctx.beginPath();
    ctx.moveTo(-0.115 * H, -0.82 * H); ctx.lineTo(0.115 * H, -0.82 * H); ctx.lineTo(0.13 * H, -0.6 * H); ctx.lineTo(0.105 * H, -0.42 * H);
    ctx.lineTo(-0.03 * H, -0.44 * H); ctx.lineTo(-0.2 * H, -0.33 * H); ctx.lineTo(-0.15 * H, -0.6 * H);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = P.white;
    ctx.beginPath(); ctx.moveTo(0.03 * H, -0.82 * H); ctx.lineTo(0.115 * H, -0.82 * H); ctx.lineTo(0.1 * H, -0.66 * H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = P.black;
    ctx.beginPath(); ctx.ellipse(0.075 * H, -0.8 * H, 0.03 * H, 0.014 * H, 0, 0, TAU); ctx.fill();
    // 手杖与前臂
    const hx = wk.lerp(0.19, 0.34, reach) * H, hy = wk.lerp(-0.53, -0.9, reach) * H, ca = 0.2 + Math.sin(ph) * 0.12 * stride - reach * 1.5;
    ctx.strokeStyle = P.black; ctx.lineWidth = 0.02 * H;
    ctx.beginPath(); ctx.moveTo(hx + Math.sin(ca) * 0.52 * H, hy + Math.cos(ca) * 0.52 * H); ctx.lineTo(hx, hy); ctx.arc(hx - 0.03 * H, hy, 0.03 * H, 0, Math.PI, true); ctx.stroke();
    ctx.strokeStyle = P.dark; ctx.lineWidth = 0.07 * H;
    ctx.beginPath(); ctx.moveTo(0.03 * H, -0.77 * H); ctx.lineTo(wk.lerp(0.06, 0.2, reach) * H, wk.lerp(-0.62, -0.8, reach) * H); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = P.black; ctx.lineWidth = 0.052 * H;
    ctx.beginPath(); ctx.moveTo(0.03 * H, -0.77 * H); ctx.lineTo(wk.lerp(0.06, 0.2, reach) * H, wk.lerp(-0.62, -0.8, reach) * H); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.fillStyle = P.white;
    ctx.beginPath(); ctx.arc(hx, hy, 0.028 * H, 0, TAU); ctx.fill();
    // 头：脸、鼻、眼、小胡子
    ctx.beginPath(); ctx.arc(0.01 * H, -0.905 * H, 0.082 * H, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0.093 * H, -0.9 * H, 0.02 * H, 0, TAU); ctx.fill();
    ctx.fillStyle = P.black;
    ctx.beginPath(); ctx.arc(0.048 * H, -0.922 * H, 0.012 * H, 0, TAU); ctx.fill();
    ctx.strokeStyle = P.black; ctx.lineWidth = 0.016 * H;
    ctx.beginPath(); ctx.moveTo(0.035 * H, -0.87 * H); ctx.quadraticCurveTo(0.065 * H, -0.885 * H, 0.1 * H, -0.862 * H); ctx.stroke();
    ctx.lineWidth = 0.008 * H;
    ctx.beginPath(); ctx.moveTo(0.03 * H, -0.945 * H); ctx.lineTo(0.065 * H, -0.95 * H); ctx.stroke();
    if (o.hat !== false) S.hat(ctx, 0.01 * H, -0.962 * H, 0.125 * H, 0);
    else { ctx.lineWidth = 0.012 * H; for (const [x, a] of [[-0.03, -0.5], [0.01, 0], [0.045, 0.45]]) { ctx.beginPath(); ctx.moveTo(x * H, -0.982 * H); ctx.lineTo((x + Math.sin(a) * 0.035) * H, (-0.982 - Math.cos(a) * 0.035) * H); ctx.stroke(); } }
    ctx.restore();
  };

  /** 圆顶礼帽：帽檐、圆顶、一道灰色帽带；(x, y) 为帽檐中心，size 为帽檐半宽。 */
  S.hat = function (ctx, x, y, size, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = P.black;
    ctx.beginPath(); ctx.ellipse(0, 0, size, size * 0.17, 0, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -size * 0.1, size * 0.62, Math.PI, 0); ctx.fill();
    ctx.fillStyle = P.mid;
    ctx.fillRect(-size * 0.62, -size * 0.24, size * 1.24, size * 0.11);
    ctx.restore();
  };

  /** 风：几道白色细弧线向一侧划过（t 推动），表示起风。 */
  S.wind = function (ctx, s, t, alpha = 1) {
    ctx.save();
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * alpha})`;
    ctx.lineWidth = 3 * s.u;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const q = (t * 0.8 + i * 0.21) % 1, y = s.H * (0.2 + i * 0.1), x = -0.2 * s.W + q * 1.4 * s.W;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 80 * s.u, y - 20 * s.u, x + 160 * s.u, y); ctx.stroke();
    }
    ctx.restore();
  };

  /**
   * 字幕卡：黑底、白色花边框、居中衬线大字，逐渐亮起。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {string[]} lines
   * @param {{progress?:number, size?:number}} [o]
   */
  S.card = function (ctx, s, lines, o = {}) {
    const k = wk.clamp(o.progress ?? 1), u = s.u;
    ctx.save();
    ctx.fillStyle = P.black;
    ctx.fillRect(0, 0, s.W, s.H);
    ctx.globalAlpha = wk.ease.sineInOut(k);
    ctx.strokeStyle = P.white;
    ctx.lineWidth = 3 * u;
    const m = 120 * u;
    ctx.strokeRect(m, m * 0.8, s.W - 2 * m, s.H - 1.6 * m);
    ctx.lineWidth = 1.2 * u;
    ctx.strokeRect(m + 14 * u, m * 0.8 + 14 * u, s.W - 2 * m - 28 * u, s.H - 1.6 * m - 28 * u);
    for (const [cx, cy] of [[m, m * 0.8], [s.W - m, m * 0.8], [m, s.H - m * 0.8], [s.W - m, s.H - m * 0.8]]) { ctx.beginPath(); ctx.arc(cx, cy, 12 * u, 0, TAU); ctx.fillStyle = P.white; ctx.fill(); }
    const size = (o.size ?? 84) * u;
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(size));
    ctx.fillStyle = P.white;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach((ln, i) => ctx.fillText(ln, s.W / 2, s.H / 2 + (i - (lines.length - 1) / 2) * size * 1.4));
    ctx.restore();
  };

  /**
   * 片尾字：圈收之后留在黑处的一个大字，上下各一道短线，逐渐亮起。画在圈入圈出之后。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{u:number}} s
   * @param {string} text
   * @param {{x:number, y:number, progress?:number, size?:number}} o
   */
  S.endTitle = function (ctx, s, text, o) {
    const k = wk.ease.sineInOut(wk.clamp(o.progress ?? 1)), size = (o.size ?? 150) * s.u;
    if (k <= 0) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = k;
    ctx.fillStyle = P.white;
    ctx.font = wk.font('ZCOOL XiaoWei', Math.round(size));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, o.x, o.y);
    ctx.fillRect(o.x - size * 0.5, o.y - size * 0.86, size, 3 * s.u);
    ctx.fillRect(o.x - size * 0.5, o.y + size * 0.86, size, 3 * s.u);
    for (const dy of [-0.86, 0.86]) { ctx.beginPath(); ctx.arc(o.x, o.y + dy * size, 7 * s.u, 0, TAU); ctx.fill(); }
    ctx.restore();
  };

  /**
   * 圈入圈出：画面外围黑色，中间一个圆孔，半径随 k（0 全黑，1 全开）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {number} k
   * @param {number[]} [at] 圆心，默认画面中心
   */
  S.iris = function (ctx, s, k, at) {
    if (k >= 1) return;
    const [cx, cy] = at || [s.W / 2, s.H / 2];
    const R = Math.hypot(Math.max(cx, s.W - cx), Math.max(cy, s.H - cy)) * wk.ease.sineInOut(wk.clamp(k));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.rect(0, 0, s.W, s.H);
    ctx.arc(cx, cy, Math.max(0.1, R), 0, TAU);
    ctx.fill('evenodd');
    ctx.restore();
  };

  /**
   * 默片后期：黑白、高对比、颗粒、划痕尘点、闪烁、暗角、圆角片框。每帧最后调用（圈入圈出之前）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   */
  S.finish = function (ctx, s) {
    wk.post.tone(ctx, s, { mode: 'mono', contrast: 1.2 });
    wk.post.grain(ctx, s, { amount: 0.3, size: 1.8 });
    wk.post.damage(ctx, s, { scratches: 1.2, dust: 4, alpha: 0.55 });
    wk.post.flicker(ctx, s, { amount: 0.06 });
    wk.post.vignette(ctx, s, { amount: 0.6, inner: 0.3 });
    wk.post.matte(ctx, s, { round: 70 });
  };
})();
