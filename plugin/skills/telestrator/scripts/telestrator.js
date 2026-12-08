/* 体育战术板 · 风格积木 —— 挂在 wk.telestrator 下。依赖 wk.c2d、wk.vg（svg-gsap）。
 * 赛事转播里解说员在画面上手绘讲解的语言：带透视的球场示意（草皮条纹、白线、球门、看台）、
 * 两队的简化小人与球，上面叠发亮的手绘标注——圈、跑位实线、传球虚线、聚光圆环、区域高亮、距离标注。
 * 球场用「米」做单位：X 沿球场长边（-52.5 … 52.5，进攻方向为 +X），Y 沿宽边（0 是近端边线，68 是远端边线）。
 * 所有标注都画在球场平面上，跟着机位一起动。屏幕上的长度已乘 s.u。
 */
(function () {
  'use strict';
  const K = wk.c2d, V = wk.vg;
  const T = (wk.telestrator = {});
  const TAU = Math.PI * 2, FONT = 'Noto Sans SC', NUM = 'Inter', HL = 52.5, FW = 68, GY0 = 30.34, GY1 = 37.66;

  /** 色板（STYLE.md「2. 色彩」） */
  T.palette = {
    grassA: '#2F8A4B', grassB: '#297D43', apron: '#1B5530', line: '#EAF2E6',
    home: '#2B6BFF', homeDark: '#153C9E', away: '#FF7A1A', awayDark: '#A94708', keeper: '#8B5CF6', keeperDark: '#5530B5', skin: '#F1C9A5',
    mark: '#FFE94A', pass: '#62E6FF', white: '#FFFFFF', ink: '#0B1220', panel: '#101A30', stand: '#141B2B',
  };
  const P = T.palette;
  /** 球场尺寸（米）。 */
  T.FIELD = { half: HL, width: FW, goal: [GY0, GY1] };
  /** 版面边距。 */
  T.safe = (s) => ({ x: (s.orientation === 'portrait' ? 0.05 : 0.04) * s.W, y: 0.045 * s.H });

  /**
   * 机位：看向球场上的 (x, y)，zoom 推近。横屏缺省在边线一侧的高位（axis 'side'），竖屏缺省在本方半场后方的高位、沿球场纵向看（axis 'end'）。
   * 返回的 cam.p(X, Y, h) 把球场上的点（h 为离地高度，米）投到屏幕；cam.scale(X, Y) 是该处每米多少像素；cam.squash(X, Y) 是地面圆被压扁的比例。
   * @param {object} s @param {{x?:number, y?:number, zoom?:number, axis?:'side'|'end', sy?:number}} [o]
   */
  T.cam = function (s, o = {}) {
    const axis = o.axis || (s.orientation === 'portrait' ? 'end' : 'side'), side = axis === 'side';
    const x = o.x ?? 26, y = o.y ?? 34, zoom = o.zoom ?? 1, Hc = side ? 60 : 120, D = side ? 70 : 40;
    const F = zoom * (side ? 0.87 * Math.min(s.W, (s.H * 16) / 9) : 0.59 * Math.min(s.W, (s.H * 9) / 16));
    const dep = side ? (X, Y) => Y + D : (X) => X + D, lat = side ? (X) => X - x : (X, Y) => y - Y;
    const Zc = dep(x, y), cx = s.W / 2, cy = (o.sy ?? 0.47) * s.H;
    return {
      axis, x, y, zoom, F, u: s.u, depth: dep,
      p(X, Y, h = 0) { const Z = Math.max(8, dep(X, Y)); return [cx + (F * lat(X, Y)) / Z, cy + F * ((Hc - h) / Z - Hc / Zc)]; },
      scale(X, Y) { return F / Math.max(8, dep(X, Y)); },
      squash(X, Y) { return Hc / Math.max(8, dep(X, Y)); },
    };
  };
  /** 两个机位参数之间插值（zoom 按比例）。 */
  T.blend = (a, b, k) => ({ x: wk.lerp(a.x, b.x, k), y: wk.lerp(a.y, b.y, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) });

  // ---------- 球场 ----------
  function quad(ctx, cam, pts) {
    ctx.beginPath();
    pts.forEach((q, i) => { const [sx, sy] = cam.p(q[0], q[1], q[2] || 0); if (i) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy); });
    ctx.closePath();
  }
  /** 球场上的一条折线：分成小段，线宽随远近变化。wm 为线宽（米）。 */
  function wline(ctx, cam, pts, wm, minW) {
    ctx.lineCap = 'round';
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
      for (let j = 0; j < n; j++) {
        const x0 = wk.lerp(a[0], b[0], j / n), y0 = wk.lerp(a[1], b[1], j / n), x1 = wk.lerp(a[0], b[0], (j + 1) / n), y1 = wk.lerp(a[1], b[1], (j + 1) / n);
        const p0 = cam.p(x0, y0, a[2] || 0), p1 = cam.p(x1, y1, b[2] || 0);
        ctx.lineWidth = Math.max((minW ?? 1.4) * cam.u, wm * cam.scale((x0 + x1) / 2, (y0 + y1) / 2));
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
      }
    }
  }
  const arcW = (cx, cy, r, a0, a1, n = 28) => Array.from({ length: n + 1 }, (_, i) => { const a = wk.lerp(a0, a1, i / n); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });

  let SEATS = null;
  function seats() {
    if (SEATS) return SEATS;
    const r = wk.rng(907), pal = ['#222C44', '#2C3854', '#3B4968', '#56627D', '#8A94AA', '#C9CFDA', '#B4573C', '#2D5CA6', '#D8A23E'], wt = [5, 5, 4, 3, 2, 1, 1, 1, 1], bag = [];
    wt.forEach((w, i) => { for (let j = 0; j < w; j++) bag.push(pal[i]); });
    SEATS = Array.from({ length: 4096 }, () => ({ c: r.pick(bag), ph: r() * TAU, hop: r() < 0.12 }));
    return SEATS;
  }
  /** 一面看台：rows 排座位，每排沿 along 方向排开；at(i, r) 给出第 r 排第 i 个座位的球场坐标与高度。 */
  function stand(ctx, s, cam, n, rows, at, t, base) {
    const S = seats();
    ctx.fillStyle = P.stand;
    quad(ctx, cam, base); ctx.fill();
    for (let r = rows - 1; r >= 0; r--) {
      for (let i = 0; i < n; i++) {
        const q = at(i, r), [sx, sy] = cam.p(q[0], q[1], q[2]);
        if (sx < -20 || sx > s.W + 20 || sy < -20 || sy > s.H + 20) continue;
        const sc = cam.scale(q[0], q[1]), seat = S[(r * 131 + i * 7) % 4096], hop = seat.hop ? Math.max(0, Math.sin(t * 5 + seat.ph)) * 0.25 * sc : 0;
        ctx.fillStyle = seat.c;
        ctx.fillRect(sx - 0.3 * sc, sy - 0.75 * sc - hop, 0.6 * sc, 0.75 * sc);
      }
    }
  }
  /** 球门（sg = 1 为 +X 一端）：立柱、横梁与斜面球网；net 给出球撞网的位置与鼓起量。 */
  function goal(ctx, cam, sg, net) {
    const X0 = sg * HL, dx = sg * 2.2, top = 2.44, b = net?.bulge || 0, by = net?.y ?? 34, bh = net?.h ?? 1;
    const pt = (Y, v) => { const h = top * (1 - v), push = b ? b * Math.exp(-((Y - by) ** 2 + ((h - bh) * 1.6) ** 2) / 2.4) : 0; return cam.p(X0 + dx * v + sg * push, Y, h); };
    const sc = cam.scale(X0, 34);
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = Math.max(1 * cam.u, 0.045 * sc);
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) { const Y = wk.lerp(GY0, GY1, i / 12); for (let j = 0; j <= 8; j++) { const q = pt(Y, j / 8); if (j) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } }
    for (let j = 1; j <= 5; j++) { for (let i = 0; i <= 12; i++) { const q = pt(wk.lerp(GY0, GY1, i / 12), j / 5); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } }
    for (const Y of [GY0, GY1]) for (let j = 1; j <= 4; j++) { const v = j / 5, a = cam.p(X0 + dx * v, Y, top * (1 - v)), c = cam.p(X0 + dx * v, Y, 0), d = cam.p(X0, Y, top * (1 - v)); ctx.moveTo(a[0], a[1]); ctx.lineTo(c[0], c[1]); ctx.moveTo(a[0], a[1]); ctx.lineTo(d[0], d[1]); }
    ctx.stroke();
    ctx.strokeStyle = P.white;
    wline(ctx, cam, [[X0, GY1, 0], [X0, GY1, top]], 0.16, 2.4);
    wline(ctx, cam, [[X0, GY1, top], [X0, GY0, top]], 0.16, 2.4);
    wline(ctx, cam, [[X0, GY0, 0], [X0, GY0, top]], 0.16, 2.4);
    ctx.restore();
  }

  /**
   * 球场（每帧第一句）：外围草地、草皮条纹、白线、两端球门、远端广告板与看台。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {object} cam T.cam 的返回值
   * @param {{t?:number, net?:{bulge:number, y:number, h:number}}} [o] t 让看台上零星的观众起伏；net 为 +X 端球网的鼓起
   */
  T.pitch = function (ctx, s, cam, o = {}) {
    const t = o.t ?? 0;
    ctx.save();
    const ap = ctx.createLinearGradient(0, 0, 0, s.H);
    ap.addColorStop(0, '#17492A'); ap.addColorStop(1, P.apron);
    ctx.fillStyle = ap; ctx.fillRect(0, 0, s.W, s.H);
    // 看台与广告板（远端边线外、+X 端球门后）
    stand(ctx, s, cam, 126, 18, (i, r) => [-63 + i, 76 + r * 0.9, 1.4 + r * 0.75], t, [[-64, 75, 0], [64, 75, 0], [64, 93, 15.5], [-64, 93, 15.5]]);
    stand(ctx, s, cam, 78, 18, (i, r) => [61 + r * 0.9, -5 + i, 1.4 + r * 0.75], t, [[60, -6, 0], [60, 74, 0], [78, 74, 15.5], [78, -6, 15.5]]);
    const boards = ['#10203F', '#E6ECF4', '#10203F', '#19A08F'];
    for (let i = 0; i < 15; i++) {
      const x0 = -60 + i * 8;
      ctx.fillStyle = boards[i % 4]; quad(ctx, cam, [[x0, 73, 0], [x0 + 7.7, 73, 0], [x0 + 7.7, 73, 1.1], [x0, 73, 1.1]]); ctx.fill();
      const [gx, gy] = cam.p(x0 + 3.85, 73, 0.55), r = 0.32 * cam.scale(x0, 73);
      ctx.fillStyle = i % 4 === 1 ? '#10203F' : 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      if (i % 3 === 0) ctx.arc(gx, gy, r, 0, TAU); else if (i % 3 === 1) { ctx.moveTo(gx - r * 2.4, gy - r * 0.5); ctx.lineTo(gx + r * 2.4, gy - r * 0.5); ctx.lineTo(gx + r * 2.4, gy + r * 0.5); ctx.lineTo(gx - r * 2.4, gy + r * 0.5); } else { ctx.moveTo(gx - r, gy + r); ctx.lineTo(gx, gy - r); ctx.lineTo(gx + r, gy + r); }
      ctx.fill();
    }
    for (let i = 0; i < 9; i++) { const y0 = -2 + i * 8; ctx.fillStyle = boards[(i + 1) % 4]; quad(ctx, cam, [[58, y0, 0], [58, y0 + 7.7, 0], [58, y0 + 7.7, 1.1], [58, y0, 1.1]]); ctx.fill(); }
    // 草皮：先整块铺一色，再隔条铺另一色；横向再压一层很淡的格
    ctx.fillStyle = P.grassB; quad(ctx, cam, [[-HL - 3, -3], [HL + 3, -3], [HL + 3, FW + 3], [-HL - 3, FW + 3]]); ctx.fill();
    ctx.fillStyle = P.grassA;
    for (let i = 0; i < 20; i += 2) { const x0 = -HL + i * 5.25; quad(ctx, cam, [[x0, 0], [x0 + 5.25, 0], [x0 + 5.25, FW], [x0, FW]]); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    for (let j = 0; j < 8; j += 2) { quad(ctx, cam, [[-HL, j * 8.5], [HL, j * 8.5], [HL, (j + 1) * 8.5], [-HL, (j + 1) * 8.5]]); ctx.fill(); }
    // 白线
    ctx.strokeStyle = P.line; ctx.fillStyle = P.line;
    const lw = 0.2;
    wline(ctx, cam, [[-HL, 0], [HL, 0], [HL, FW], [-HL, FW], [-HL, 0]], lw);
    wline(ctx, cam, [[0, 0], [0, FW]], lw);
    wline(ctx, cam, arcW(0, 34, 9.15, 0, TAU, 48), lw);
    for (const sg of [-1, 1]) {
      wline(ctx, cam, [[sg * HL, 13.84], [sg * 36, 13.84], [sg * 36, 54.16], [sg * HL, 54.16]], lw);
      wline(ctx, cam, [[sg * HL, 24.84], [sg * 47, 24.84], [sg * 47, 43.16], [sg * HL, 43.16]], lw);
      wline(ctx, cam, sg > 0 ? arcW(41.5, 34, 9.15, Math.PI - 0.926, Math.PI + 0.926, 16) : arcW(-41.5, 34, 9.15, -0.926, 0.926, 16), lw);
      wline(ctx, cam, arcW(sg * HL, 0, 1, sg > 0 ? Math.PI / 2 : 0, sg > 0 ? Math.PI : Math.PI / 2, 5), lw);
      wline(ctx, cam, arcW(sg * HL, FW, 1, sg > 0 ? Math.PI : -Math.PI / 2, sg > 0 ? Math.PI * 1.5 : 0, 5), lw);
    }
    for (const [dx, dy] of [[0, 34], [41.5, 34], [-41.5, 34]]) { const [sx, sy] = cam.p(dx, dy), r = Math.max(2 * s.u, 0.3 * cam.scale(dx, dy)); ctx.beginPath(); ctx.ellipse(sx, sy, r, r * cam.squash(dx, dy), 0, 0, TAU); ctx.fill(); }
    goal(ctx, cam, -1, null);
    goal(ctx, cam, 1, o.net);
    ctx.restore();
  };

  // ---------- 球员与球 ----------
  /**
   * 简化小人：地上的影子、两条腿、短裤、带号码的球衣、手臂与头。跑动时腿和手臂按 phase 摆动，身体前倾。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {object} cam
   * @param {{x:number, y:number, team?:'home'|'away'|'keeper', no?:number|string, phase?:number, speed?:number, face?:number, tilt?:number, size?:number, alpha?:number}} p
   *   speed 0..1 为摆动幅度；face 1 朝右、-1 朝左；tilt 整个人绕脚倾倒的弧度（扑救）；size 相对真人的放大倍数（缺省 2.1，示意用）
   */
  T.player = function (ctx, s, cam, p) {
    const [bx, by] = cam.p(p.x, p.y), sc = cam.scale(p.x, p.y), h = 1.8 * (p.size ?? 2.1) * sc;
    if (bx < -h || bx > s.W + h || by < -h * 0.2 || by > s.H + h * 1.2) return;
    const team = p.team || 'home', col = team === 'home' ? P.home : team === 'away' ? P.away : P.keeper, dark = team === 'home' ? P.homeDark : team === 'away' ? P.awayDark : P.keeperDark;
    const sp = wk.clamp(p.speed ?? 0), face = p.face ?? 1, sw = Math.sin(p.phase ?? 0) * sp;
    ctx.save();
    ctx.globalAlpha *= p.alpha ?? 1;
    ctx.fillStyle = 'rgba(5,22,12,0.34)';
    ctx.beginPath(); ctx.ellipse(bx + h * 0.1, by, h * 0.27, h * 0.27 * cam.squash(p.x, p.y) * 0.8, 0, 0, TAU); ctx.fill();
    ctx.translate(bx, by);
    ctx.rotate((p.tilt ?? 0) + face * 0.13 * sp);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    // 腿与鞋
    for (const sgn of [-1, 1]) {
      const l = sw * sgn, fx = sgn * 0.065 * h * (1 - sp) + face * 0.23 * h * l, fy = -0.09 * h * Math.max(0, -l);
      ctx.strokeStyle = team === 'home' ? '#E9EEF7' : dark; ctx.lineWidth = 0.095 * h;
      ctx.beginPath(); ctx.moveTo(sgn * 0.05 * h, -0.45 * h); ctx.lineTo(fx, fy - 0.05 * h); ctx.stroke();
      ctx.fillStyle = '#10151F';
      ctx.beginPath(); ctx.ellipse(fx + face * 0.03 * h, fy - 0.03 * h, 0.075 * h, 0.04 * h, 0, 0, TAU); ctx.fill();
    }
    // 后臂、短裤、球衣、前臂
    const arm = (sgn) => {
      const a = -sw * sgn;
      ctx.strokeStyle = col; ctx.lineWidth = 0.085 * h;
      ctx.beginPath(); ctx.moveTo(sgn * 0.14 * h, -0.77 * h); ctx.lineTo(sgn * 0.19 * h + face * 0.16 * h * a, -0.55 * h - 0.05 * h * Math.abs(a)); ctx.stroke();
      ctx.fillStyle = P.skin;
      ctx.beginPath(); ctx.arc(sgn * 0.19 * h + face * 0.16 * h * a, -0.55 * h - 0.05 * h * Math.abs(a), 0.045 * h, 0, TAU); ctx.fill();
    };
    arm(-face);
    ctx.fillStyle = team === 'home' ? P.white : P.ink;
    ctx.beginPath(); ctx.roundRect(-0.135 * h, -0.54 * h, 0.27 * h, 0.17 * h, 0.04 * h); ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.roundRect(-0.155 * h, -0.83 * h, 0.31 * h, 0.36 * h, [0.08 * h, 0.08 * h, 0.03 * h, 0.03 * h]); ctx.fill();
    ctx.fillStyle = K.rgba(dark, 0.55);
    ctx.beginPath(); ctx.roundRect(0.155 * h * face - (face > 0 ? 0.085 * h : 0), -0.83 * h, 0.085 * h, 0.36 * h, 0.03 * h); ctx.fill();
    if (p.no != null && h > 40 * s.u) {
      ctx.fillStyle = P.white; ctx.font = V.font(NUM, 0.21 * h, '800'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(String(p.no), -0.01 * h * face, -0.575 * h);
    }
    arm(face);
    // 头
    const hx = face * 0.025 * h * sp, hy = -0.935 * h, hr = 0.098 * h;
    ctx.fillStyle = P.skin; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2B2019'; ctx.beginPath(); ctx.arc(hx, hy, hr, Math.PI * 1.02 - face * 0.25, TAU - 0.02 * Math.PI - face * 0.25); ctx.fill();
    ctx.restore();
  };

  /**
   * 球：地上的影子与离地 h 米的球（示意放大）。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {object} cam @param {{x:number, y:number, h?:number, spin?:number}} b
   */
  T.ball = function (ctx, s, cam, b) {
    const sc = cam.scale(b.x, b.y), r = Math.max(4 * s.u, 0.42 * sc), [gx, gy] = cam.p(b.x, b.y), [bx, by] = cam.p(b.x, b.y, (b.h || 0) + 0.42), a = b.spin || 0;
    ctx.save();
    ctx.fillStyle = `rgba(5,22,12,${0.38 / (1 + (b.h || 0) * 0.4)})`;
    ctx.beginPath(); ctx.ellipse(gx + r * 0.3, gy, r * 1.05, r * 0.5, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = P.white; ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#1B2330';
    ctx.beginPath(); ctx.arc(bx + Math.cos(a) * r * 0.15, by + Math.sin(a) * r * 0.15, r * 0.32, 0, TAU); ctx.fill();
    for (let i = 0; i < 5; i++) { const q = a + (i / 5) * TAU; ctx.beginPath(); ctx.arc(bx + Math.cos(q) * r * 0.95, by + Math.sin(q) * r * 0.95, r * 0.26, 0, TAU); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(11,18,32,0.55)'; ctx.lineWidth = Math.max(1, r * 0.1); ctx.beginPath(); ctx.arc(bx, by, r, 0, TAU); ctx.stroke();
    ctx.restore();
  };

  /**
   * 一起画球员和球：按远近排序，远的先画。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {object} cam @param {object[]} players T.player 的参数表 @param {object} [ball] T.ball 的参数
   */
  T.cast = function (ctx, s, cam, players, ball) {
    const items = players.map((p) => ({ d: cam.depth(p.x, p.y), p }));
    if (ball) items.push({ d: cam.depth(ball.x, ball.y) - 0.01, b: ball });
    items.sort((a, b) => b.d - a.d);
    for (const it of items) { if (it.b) T.ball(ctx, s, cam, it.b); else T.player(ctx, s, cam, it.p); }
  };

  // ---------- 手绘标注 ----------
  const PATHS = new Map();
  /** 手绘线：把球场上的控制点平滑成曲线，再加一点手抖（种子决定）。返回等距采样点与累计长度（米）。 */
  function hand(pts, seed, wob) {
    const key = seed + '|' + wob + '|' + pts.map((p) => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(';');
    let out = PATHS.get(key);
    if (out) return out;
    const sm = K.smoothPath(pts, 0.5), r = wk.rng(seed), a = r() * TAU, b = r() * TAU, n = sm.pts.length;
    const q = sm.pts.map((p, i) => {
      const p0 = sm.pts[Math.max(0, i - 1)], p1 = sm.pts[Math.min(n - 1, i + 1)], tx = p1[0] - p0[0], ty = p1[1] - p0[1], L = Math.hypot(tx, ty) || 1, d = sm.len[i];
      const w = wob * (0.6 * Math.sin(d * 0.42 + a) + 0.4 * Math.sin(d * 1.07 + b)) * Math.min(1, d / 2, (sm.total - d) / 2);
      return [p[0] - (ty / L) * w, p[1] + (tx / L) * w];
    });
    out = { pts: q, len: sm.len, total: sm.total, raw: sm.pts };
    if (PATHS.size > 300) PATHS.clear();
    PATHS.set(key, out);
    return out;
  }
  /** 取一段（from..to 为 0..1 的长度比例）并投到屏幕。 */
  function slice(cam, path, from, to) {
    const a = from * path.total, b = to * path.total, out = [];
    for (let i = 0; i < path.pts.length; i++) {
      const d = path.len[i];
      if (d < a) { const d1 = path.len[i + 1]; if (d1 !== undefined && d1 > a) { const k = (a - d) / (d1 - d), p = path.pts[i], q = path.pts[i + 1]; out.push(cam.p(wk.lerp(p[0], q[0], k), wk.lerp(p[1], q[1], k))); } continue; }
      if (d > b) { const d0 = path.len[i - 1]; if (d0 !== undefined && d0 < b) { const k = (b - d0) / (d - d0), p = path.pts[i - 1], q = path.pts[i]; out.push(cam.p(wk.lerp(p[0], q[0], k), wk.lerp(p[1], q[1], k))); } break; }
      out.push(cam.p(path.pts[i][0], path.pts[i][1]));
    }
    return out;
  }
  /** 发亮的笔画：外面两层光晕、一层本色、中间一道白芯。 */
  function glow(ctx, pts, w, color, o = {}) {
    if (pts.length < 2) return;
    const a = o.alpha ?? 1;
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (o.dash) { ctx.setLineDash(o.dash); ctx.lineDashOffset = o.offset || 0; }
    const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); if (o.close) ctx.closePath(); };
    for (const [m, al, c] of [[3.4, 0.15, color], [2, 0.3, color], [1, 0.96, color], [0.3, 0.8, '#FFFFFF']]) { ctx.strokeStyle = K.rgba(c, al * a); ctx.lineWidth = w * m; path(); ctx.stroke(); }
    ctx.restore();
  }
  const penW = (s, cam, w) => (w ?? 7) * s.u * Math.pow(cam.zoom, 0.6);
  const scrLen = (pts) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; };
  function line(ctx, s, cam, pts, o, dashed) {
    const k = wk.clamp(o.k ?? 1), from = wk.clamp(o.from ?? 0), al = o.alpha ?? 1;
    if (k <= from || al <= 0) return;
    const path = hand(pts, o.seed ?? 1, o.wobble ?? (dashed ? 0.12 : 0.3)), w = penW(s, cam, o.width), P2 = slice(cam, path, from, k);
    if (P2.length < 2) return;
    const dash = dashed ? [w * 1.5, w * 2.6] : null, off = dashed && from > 0 ? scrLen(slice(cam, path, 0, from)) : 0;
    glow(ctx, P2, w, o.color, { alpha: al, dash, offset: off });
    if (o.head !== false) {
      const e = P2[P2.length - 1], b = slice(cam, path, Math.max(from, k - 1.6 / path.total), k)[0] || P2[0], ang = Math.atan2(e[1] - b[1], e[0] - b[0]), L = w * 3.6 * Math.min(1, (k - from) * path.total / 3);
      for (const d of [-1, 1]) glow(ctx, [[e[0] - Math.cos(ang + d * 0.5) * L, e[1] - Math.sin(ang + d * 0.5) * L], e], w, o.color, { alpha: al });
    }
  }
  /**
   * 跑位实线：沿球场上的控制点画一条带箭头的手绘实线。k 画到哪（0..1），from 从哪开始（播放时用它把跑过的部分收掉）。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {object} cam @param {number[][]} pts 球场坐标 [[x, y], …]
   * @param {{k?:number, from?:number, color?:string, width?:number, seed?:number, alpha?:number, head?:boolean, wobble?:number}} [o]
   */
  T.run = (ctx, s, cam, pts, o = {}) => line(ctx, s, cam, pts, { color: P.mark, ...o }, false);
  /** 传球虚线：同 T.run，画成虚线，缺省用传球色。 */
  T.pass = (ctx, s, cam, pts, o = {}) => line(ctx, s, cam, pts, { color: P.pass, ...o }, true);
  /**
   * 沿线取位置：返回控制点连成的曲线（不带手抖）上长度比例 k 处的球场坐标与朝向，供「按线播放」时移动球员和球。
   * @param {number[][]} pts @param {number} k @returns {{x:number, y:number, dx:number, dy:number}}
   */
  T.along = function (pts, k) {
    const path = hand(pts, 0, 0), d = wk.clamp(k) * path.total, R = path.raw;
    let i = 1;
    while (i < R.length - 1 && path.len[i] < d) i++;
    const a = R[i - 1], b = R[i], f = wk.clamp((d - path.len[i - 1]) / Math.max(1e-6, path.len[i] - path.len[i - 1]));
    return { x: wk.lerp(a[0], b[0], f), y: wk.lerp(a[1], b[1], f), dx: b[0] - a[0], dy: b[1] - a[1] };
  };
  /**
   * 手绘圈：在球场平面上绕 (x, y) 画一圈多一点，起笔与收笔错开，像真用笔圈出来的。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {object} cam
   * @param {{x:number, y:number, r?:number, k?:number, color?:string, width?:number, seed?:number, alpha?:number}} o r 为半径（米）
   */
  T.ring = function (ctx, s, cam, o) {
    const k = wk.clamp(o.k ?? 1), al = o.alpha ?? 1;
    if (k <= 0 || al <= 0) return;
    const r = o.r ?? 2.4, rnd = wk.rng(o.seed ?? 5), a0 = rnd.range(0.4, 1.4), ph = rnd() * TAU, N = 64, n = Math.max(2, Math.round(N * k)), pts = [];
    for (let i = 0; i <= n; i++) { const f = i / N, a = a0 + f * TAU * 1.1, rr = r * (1 + 0.1 * (f - 0.5) + 0.035 * Math.sin(a * 3 + ph)); pts.push(cam.p(o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr)); }
    glow(ctx, pts, penW(s, cam, o.width), o.color || P.mark, { alpha: al });
  };
  /**
   * 聚光圆环：脚下一块发亮的圆、一圈慢转的短弧、一束向上的淡光。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {object} cam
   * @param {{x:number, y:number, r?:number, k?:number, t?:number, color?:string}} o
   */
  T.spot = function (ctx, s, cam, o) {
    const k = wk.ease.cubicOut(wk.clamp(o.k ?? 1));
    if (k <= 0) return;
    const r = (o.r ?? 2.6) * k, color = o.color || P.mark, [cx, cy] = cam.p(o.x, o.y), sc = cam.scale(o.x, o.y), rx = r * sc, sq = cam.squash(o.x, o.y), t = o.t ?? 0;
    ctx.save();
    const beam = ctx.createLinearGradient(0, cy, 0, cy - 9 * sc);
    beam.addColorStop(0, K.rgba(color, 0.2 * k)); beam.addColorStop(1, K.rgba(color, 0));
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(cx - rx, cy); ctx.lineTo(cx - rx * 0.55, cy - 9 * sc); ctx.lineTo(cx + rx * 0.55, cy - 9 * sc); ctx.lineTo(cx + rx, cy); ctx.fill();
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(1, sq);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, K.rgba(color, 0.5 * k)); g.addColorStop(0.7, K.rgba(color, 0.22 * k)); g.addColorStop(1, K.rgba(color, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill();
    ctx.restore();
    const w = penW(s, cam, 4);
    for (let i = 0; i < 6; i++) {
      const a0 = t * 0.9 + (i / 6) * TAU, pts = [];
      for (let j = 0; j <= 6; j++) { const a = a0 + (j / 6) * 0.62; pts.push(cam.p(o.x + Math.cos(a) * r * 0.82, o.y + Math.sin(a) * r * 0.82)); }
      glow(ctx, pts, w, color, { alpha: k });
    }
    ctx.restore();
  };
  /**
   * 区域高亮：球场平面上的半透明多边形，里面是斜向排线（随 k 扫出），外沿一圈细亮边。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {object} cam @param {number[][]} poly 球场坐标的多边形顶点
   * @param {{k?:number, color?:string, alpha?:number, step?:number}} [o] step 为排线间距（米）
   */
  T.zone = function (ctx, s, cam, poly, o = {}) {
    const k = wk.clamp(o.k ?? 1), al = o.alpha ?? 1;
    if (k <= 0 || al <= 0) return;
    const color = o.color || P.mark, e = wk.ease.cubicOut(k), step = o.step ?? 1.5, w = penW(s, cam, 3);
    ctx.save();
    quad(ctx, cam, poly);
    ctx.fillStyle = K.rgba(color, 0.2 * e * al); ctx.fill();
    ctx.save();
    ctx.clip();
    const xs = poly.map((q) => q[0]), ys = poly.map((q) => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), c0 = Math.min(...xs) + y0, c1 = Math.max(...xs) + y1;
    ctx.strokeStyle = K.rgba(color, 0.42 * al); ctx.lineWidth = Math.max(1.5 * s.u, w * 0.5);
    ctx.beginPath();
    for (let c = c0; c < c0 + (c1 - c0) * e; c += step) { const a = cam.p(c - y0, y0), b = cam.p(c - y1, y1); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.stroke();
    ctx.restore();
    const closed = poly.concat([poly[0]]), len = [0];
    for (let i = 1; i < closed.length; i++) len.push(len[i - 1] + Math.hypot(closed[i][0] - closed[i - 1][0], closed[i][1] - closed[i - 1][1]));
    glow(ctx, slice(cam, { pts: closed, len, total: len[len.length - 1] }, 0, e), w, color, { alpha: al });
    ctx.restore();
  };
  /**
   * 距离标注：两点之间一条细亮线、两端短横，中间一块写着距离的小牌。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {object} cam @param {number[]} a @param {number[]} b 球场坐标
   * @param {{k?:number, text?:string, alpha?:number, color?:string}} [o] text 缺省按两点距离写「N 米」
   */
  T.measure = function (ctx, s, cam, a, b, o = {}) {
    const k = wk.clamp(o.k ?? 1), al = o.alpha ?? 1;
    if (k <= 0 || al <= 0) return;
    const color = o.color || P.white, e = wk.ease.cubicInOut(wk.seg(k, 0, 0.7)), w = penW(s, cam, 3.2), L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    const end = [wk.lerp(a[0], b[0], e), wk.lerp(a[1], b[1], e)], tick = (q) => glow(ctx, [cam.p(q[0] - nx * 0.9, q[1] - ny * 0.9), cam.p(q[0] + nx * 0.9, q[1] + ny * 0.9)], w, color, { alpha: al });
    glow(ctx, [cam.p(a[0], a[1]), cam.p(end[0], end[1])], w, color, { alpha: al });
    tick(a);
    if (e >= 1) tick(b);
    const kt = wk.ease.cubicOut(wk.seg(k, 0.55, 1));
    if (kt > 0) {
      const text = o.text || `${Math.round(L)} 米`, fs = 28 * s.u, m = cam.p((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      ctx.save();
      ctx.globalAlpha *= kt * al;
      ctx.font = V.font(FONT, fs, '700');
      const tw = ctx.measureText(text).width + 28 * s.u, th = 46 * s.u, x = m[0] + 22 * s.u, y = m[1] - th / 2 - (1 - kt) * 10 * s.u;
      ctx.fillStyle = K.rgba(P.ink, 0.88); ctx.beginPath(); ctx.roundRect(x, y, tw, th, 6 * s.u); ctx.fill();
      ctx.strokeStyle = K.rgba(color, 0.9); ctx.lineWidth = 2 * s.u; ctx.stroke();
      ctx.fillStyle = P.white; ctx.textBaseline = 'alphabetic'; ctx.fillText(text, x + 14 * s.u, y + th / 2 + fs * 0.36);
      ctx.restore();
    }
  };
  /**
   * 人名小牌：球员头顶上方的一块亮色小牌，下面一根短线指向他。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {object} cam
   * @param {{x:number, y:number, text:string, k?:number, color?:string, size?:number, alpha?:number}} o size 为球员放大倍数（同 T.player）
   */
  T.label = function (ctx, s, cam, o) {
    const k = wk.ease.cubicOut(wk.clamp(o.k ?? 1)), al = o.alpha ?? 1;
    if (k <= 0 || al <= 0) return;
    const color = o.color || P.mark, top = cam.p(o.x, o.y, 1.8 * (o.size ?? 2.1) + 0.5), fs = 24 * s.u, gap = 34 * s.u;
    ctx.save();
    ctx.globalAlpha *= k * al;
    ctx.font = V.font(FONT, fs, '700');
    const tw = ctx.measureText(o.text).width + 26 * s.u, th = 40 * s.u, y = top[1] - gap - th + (1 - k) * 12 * s.u;
    ctx.strokeStyle = color; ctx.lineWidth = 3 * s.u; ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(top[0], y + th); ctx.stroke();
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(top[0] - tw / 2, y, tw, th, 5 * s.u); ctx.fill();
    ctx.fillStyle = P.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(o.text, top[0], y + th / 2 + fs * 0.36);
    ctx.restore();
  };

  // ---------- 定格与包装层 ----------
  /**
   * 定格压暗：整幅压一层深蓝，四角出现取景角线。画在球员之后、标注之前。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {number} k 0..1
   */
  T.freeze = function (ctx, s, k) {
    const e = wk.clamp(k);
    if (e <= 0) return;
    const u = s.u, m = 0.03 * Math.min(s.W, s.H), L = 54 * u;
    ctx.save();
    ctx.fillStyle = `rgba(5,11,26,${0.44 * e})`; ctx.fillRect(0, 0, s.W, s.H);
    ctx.strokeStyle = `rgba(255,255,255,${0.7 * e})`; ctx.lineWidth = 3 * u; ctx.lineCap = 'square';
    ctx.beginPath();
    for (const [x, y, dx, dy] of [[m, m, 1, 1], [s.W - m, m, -1, 1], [m, s.H - m, 1, -1], [s.W - m, s.H - m, -1, -1]]) { ctx.moveTo(x + dx * L, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy * L); }
    ctx.stroke();
    ctx.restore();
  };

  /** 台标：几何图形——圆角方块里一道亮色的斜笔画和一个小圆点。不是任何真实标志。 */
  T.logo = function (ctx, x, y, size) {
    ctx.save();
    ctx.fillStyle = P.ink; ctx.beginPath(); ctx.roundRect(x, y, size, size, size * 0.18); ctx.fill();
    ctx.strokeStyle = P.mark; ctx.lineWidth = size * 0.13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + size * 0.26, y + size * 0.7); ctx.quadraticCurveTo(x + size * 0.42, y + size * 0.3, x + size * 0.74, y + size * 0.3); ctx.stroke();
    ctx.fillStyle = P.white; ctx.beginPath(); ctx.arc(x + size * 0.68, y + size * 0.66, size * 0.09, 0, TAU); ctx.fill();
    ctx.restore();
  };
  /**
   * 比分牌（左上）：台标、两队色块与队名、比分、比赛时间。flash 0..1 时得分一方的数字从 prev 翻到 score，比分格闪一下亮色。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{k?:number, home:{name:string, score:number, prev?:number, color?:string}, away:{name:string, score:number, prev?:number, color?:string}, clock?:string, flash?:number}} o
   */
  T.scorebug = function (ctx, s, o) {
    const k = wk.ease.cubicOut(wk.clamp(o.k ?? 1));
    if (k <= 0) return;
    const u = s.u, m = T.safe(s), h = 60 * u, fs = 28 * u, fl = wk.clamp(o.flash ?? 0), glowK = Math.sin(Math.PI * fl);
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.translate(0, -(1 - k) * 40 * u);
    ctx.font = V.font(FONT, fs, '700');
    const wa = ctx.measureText(o.home.name).width + 52 * u, wb = ctx.measureText(o.away.name).width + 52 * u, ws = 132 * u, wc = o.clock ? 116 * u : 0;
    let x = m.x;
    const y = m.y;
    T.logo(ctx, x, y, h); x += h + 6 * u;
    ctx.fillStyle = K.rgba(P.panel, 0.94); ctx.fillRect(x, y, wa + ws + wb, h);
    const team = (tm, tx, w, left) => {
      ctx.fillStyle = tm.color; ctx.fillRect(left ? tx : tx + w - 12 * u, y, 12 * u, h);
      ctx.fillStyle = P.white; ctx.font = V.font(FONT, fs, '700'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(tm.name, tx + w / 2 + (left ? 6 : -6) * u, y + h / 2 + fs * 0.36);
    };
    team({ color: P.home, ...o.home }, x, wa, true);
    team({ color: P.away, ...o.away }, x + wa + ws, wb, false);
    // 比分格
    const sx = x + wa;
    ctx.fillStyle = P.white; ctx.fillRect(sx, y, ws, h);
    if (glowK > 0) { ctx.fillStyle = K.rgba(P.mark, glowK); ctx.fillRect(sx, y, ws, h); }
    ctx.save();
    ctx.beginPath(); ctx.rect(sx, y, ws, h); ctx.clip();
    ctx.fillStyle = P.ink; ctx.font = V.font(NUM, 38 * u, '800'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const by = y + h / 2 + 38 * u * 0.36, roll = wk.ease.cubicInOut(wk.seg(fl, 0.05, 0.45));
    const digit = (tm, dx) => {
      if (tm.prev != null && tm.prev !== tm.score && fl > 0) { ctx.fillText(String(tm.prev), dx, by - roll * h); ctx.fillText(String(tm.score), dx, by + (1 - roll) * h); } else ctx.fillText(String(tm.score), dx, by);
    };
    digit(o.home, sx + ws * 0.25); digit(o.away, sx + ws * 0.75);
    ctx.fillRect(sx + ws / 2 - 7 * u, y + h / 2 - 2 * u, 14 * u, 4 * u);
    ctx.restore();
    if (o.clock) {
      const cx = x + wa + ws + wb + 6 * u;
      ctx.fillStyle = K.rgba(P.ink, 0.92); ctx.fillRect(cx, y, wc, h);
      ctx.fillStyle = P.mark; ctx.font = V.font(NUM, 28 * u, '700'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(o.clock, cx + wc / 2, y + h / 2 + 28 * u * 0.36);
    }
    ctx.restore();
  };
  /**
   * 角标（右上）：亮色小格里是暂停或播放图标，旁边写「战术回放 · 示意」。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {{k?:number, text?:string, mode?:'freeze'|'play', t?:number}} [o]
   */
  T.tag = function (ctx, s, o = {}) {
    const k = wk.ease.cubicOut(wk.clamp(o.k ?? 1));
    if (k <= 0) return;
    const u = s.u, m = T.safe(s), h = 52 * u, fs = 24 * u, text = o.text || '战术回放 · 示意';
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.translate(0, -(1 - k) * 40 * u);
    ctx.font = V.font(FONT, fs, '700');
    const tw = ctx.measureText(text).width + 34 * u, x = s.W - m.x - tw - h, y = m.y + 4 * u;
    ctx.fillStyle = K.rgba(P.panel, 0.94); ctx.fillRect(x + h, y, tw, h);
    ctx.fillStyle = P.mark; ctx.fillRect(x, y, h, h);
    ctx.fillStyle = P.ink;
    if (o.mode === 'freeze') { ctx.fillRect(x + h * 0.3, y + h * 0.27, h * 0.14, h * 0.46); ctx.fillRect(x + h * 0.56, y + h * 0.27, h * 0.14, h * 0.46); } else { ctx.beginPath(); ctx.moveTo(x + h * 0.34, y + h * 0.25); ctx.lineTo(x + h * 0.74, y + h * 0.5); ctx.lineTo(x + h * 0.34, y + h * 0.75); ctx.fill(); }
    ctx.fillStyle = P.white; ctx.textBaseline = 'alphabetic'; ctx.fillText(text, x + h + 17 * u, y + h / 2 + fs * 0.36);
    ctx.restore();
  };
  /**
   * 讲解条（左下）：亮色序号格加一条深色字条，字条向右展开、文字升起；out 时下沉淡出。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {{k?:number, out?:number, no?:string, text:string}} o
   */
  T.caption = function (ctx, s, o) {
    const k = wk.clamp(o.k ?? 1), out = wk.ease.cubicInOut(wk.clamp(o.out ?? 0));
    if (k <= 0 || out >= 1) return;
    const u = s.u, m = T.safe(s), h = 64 * u, fs = (s.orientation === 'portrait' ? 30 : 34) * u, y = s.H - m.y - h - 8 * u;
    ctx.save();
    ctx.globalAlpha *= 1 - out;
    ctx.translate(0, out * 24 * u);
    const tw = V.measure(ctx, o.text, FONT, fs, '700') + 48 * u, kb = wk.ease.cubicOut(wk.seg(k, 0, 0.35)), kw = wk.ease.cubicOut(wk.seg(k, 0.15, 0.7));
    let x = m.x;
    if (o.no) {
      ctx.fillStyle = P.mark; ctx.fillRect(x, y + h * (1 - kb), h, h * kb);
      if (kb > 0.6) { ctx.save(); ctx.globalAlpha *= wk.seg(kb, 0.6, 1); ctx.fillStyle = P.ink; ctx.font = V.font(NUM, 34 * u, '800'); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText(o.no, x + h / 2, y + h / 2 + 34 * u * 0.36); ctx.restore(); }
      x += h;
    } else { ctx.fillStyle = P.mark; ctx.fillRect(x, y + h * (1 - kb), 10 * u, h * kb); x += 10 * u; }
    ctx.fillStyle = K.rgba(P.panel, 0.94); ctx.fillRect(x, y, tw * kw, h);
    V.line(ctx, o.text, { x: x + 24 * u, y: y + h / 2 + fs * 0.36, size: fs, family: FONT, weight: '700', color: P.white, rise: wk.seg(k, 0.4, 1) });
    ctx.restore();
  };
  /** 收尾：四角暗角与顶边一层淡压暗（缓存），让比分牌和角标压得住。每帧最后、包装层之前画。 */
  T.finish = function (ctx, s) {
    ctx.drawImage(K.cached(`tele-vig:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const v = g.createRadialGradient(w / 2, h * 0.52, Math.min(w, h) * 0.35, w / 2, h * 0.52, Math.hypot(w, h) * 0.6);
      v.addColorStop(0, 'rgba(4,12,8,0)'); v.addColorStop(1, 'rgba(4,12,8,0.5)');
      g.fillStyle = v; g.fillRect(0, 0, w, h);
      const top = g.createLinearGradient(0, 0, 0, h * 0.2);
      top.addColorStop(0, 'rgba(5,11,26,0.5)'); top.addColorStop(1, 'rgba(5,11,26,0)');
      g.fillStyle = top; g.fillRect(0, 0, w, h * 0.2);
    }), 0, 0);
  };
})();
