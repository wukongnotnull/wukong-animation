/* 地铁线路图 · 风格积木 —— 挂在 wk.transit 下。依赖 wk.c2d。
 * 示意化的轨道交通线路图：只用水平、垂直、45° 三种走向的粗彩色线，转角是统一半径的圆弧；
 * 普通站是线上的短刻度，换乘站是白底黑圈的胶囊，终点站是横跨线的短杠；站名统一字号、按方位对齐。
 * 底图是浅色纸面、浅蓝河带、浅绿公园块；图例、指北针与「示意」角标。
 * 坐标：「格」——线路图的设计网格（示范片 31 × 17 格），cam 把格映射到屏幕；线宽、字号也按格写，随推拉一起缩放（像在看一张图）。
 * 界面卡片（标题、图例、行程卡）画在屏幕坐标里，长度乘 s.u。
 */
(function () {
  'use strict';
  const K = wk.c2d;
  const T = (wk.transit = {});
  const TAU = Math.PI * 2, SANS = 'Noto Sans SC', NUM = 'Inter';

  /** 色板（STYLE.md「2. 色彩」） */
  T.palette = {
    paper: '#F7F5EF', paperDark: '#EDEAE1', frame: '#C9C4B6', ink: '#22252B', sub: '#6B6F78', faint: '#A7A9AE',
    river: '#CFE3EE', riverEdge: '#B7D3E3', riverText: '#6E98B2', park: '#DCEBD3', parkEdge: '#C6DDBA', parkText: '#6F9A62', district: '#CFCBC0',
    white: '#FFFFFF', lines: ['#E0483E', '#2F7DD1', '#F2A516', '#2BA36B', '#8E5BC7'],
  };
  const C = T.palette;
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

  /** 线路图的统一尺寸（格）：线宽、转角半径、刻度、换乘胶囊、站名字号。 */
  T.SPEC = { width: 0.24, radius: 0.7, tick: 0.2, capsule: [0.96, 0.56], ring: 0.075, label: 0.36, gap: 0.3 };
  const S = T.SPEC;

  // ---------- 机位 ----------
  /**
   * 机位：把格坐标映射到屏幕。cols × rows 为整张图的格数，zoom 1 时整张图装进画面（留 pad 边距）；(cx, cy) 为画面中心看的格点。
   * 返回 { map(p), scale 每格多少像素, apply(ctx) }。
   */
  T.cam = (s, { cx, cy, zoom = 1, cols = 31, rows = 17, pad = 0.02 } = {}) => {
    const base = Math.min((s.W * (1 - 2 * pad)) / cols, (s.H * (1 - 2 * pad)) / rows), sc = base * zoom;
    cx = cx ?? cols / 2 - 0.5; cy = cy ?? rows / 2 - 0.5;
    return { cx, cy, zoom, scale: sc, map: (p) => [s.W / 2 + (p[0] - cx) * sc, s.H / 2 + (p[1] - cy) * sc], apply(ctx) { ctx.translate(s.W / 2, s.H / 2); ctx.scale(sc, sc); ctx.translate(-cx, -cy); } };
  };
  T.blend = (a, b, k) => ({ cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) });
  /** 机位序列：[[到达, 起步, 机位], …]，sineInOut。 */
  T.path = (moves, t) => { let v = moves[0][2]; for (let i = 1; i < moves.length; i++) { const [e, s0, to] = moves[i]; v = T.blend(v, to, wk.ease.sineInOut(wk.seg(t, s0, e))); } return v; };

  // ---------- 线路几何 ----------
  /**
   * 线路：折线 pts（相邻两点只能水平、垂直或 45°），每个转角按统一半径 r 倒成圆弧。
   * 返回 { segs, total, at(d) → { x, y, ang }, locate(p) → d, trace(ctx, d0, d1) }。不合规的走向会抛错。
   */
  T.route = (pts, r = S.radius) => {
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
      if (!(Math.abs(dx) < 1e-9 || Math.abs(dy) < 1e-9 || Math.abs(Math.abs(dx) - Math.abs(dy)) < 1e-9)) throw new Error(`线路第 ${i} 段不是水平、垂直或 45°：${pts[i - 1]} → ${pts[i]}`);
    }
    const unit = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); return [dx / L, dy / L, L]; };
    const segs = []; let cur = pts[0], d = 0;
    const pushL = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > 1e-9) segs.push({ type: 'L', a, b, len: L, d0: d }); d += L; };
    for (let i = 1; i < pts.length - 1; i++) {
      const P0 = pts[i], [ux, uy] = unit(pts[i - 1], P0), [vx, vy] = unit(P0, pts[i + 1]);
      const cos = clamp(ux * vx + uy * vy, -1, 1), th = Math.acos(cos);
      if (th < 1e-6) continue;
      const tt = r * Math.tan(th / 2), T1 = [P0[0] - ux * tt, P0[1] - uy * tt], T2 = [P0[0] + vx * tt, P0[1] + vy * tt], cross = ux * vy - uy * vx;
      const n = cross > 0 ? [-uy, ux] : [uy, -ux], c = [T1[0] + n[0] * r, T1[1] + n[1] * r];
      pushL(cur, T1);
      const a0 = Math.atan2(T1[1] - c[1], T1[0] - c[0]), a1 = Math.atan2(T2[1] - c[1], T2[0] - c[0]);
      segs.push({ type: 'A', c, r, a0, a1, ccw: cross < 0, th, len: r * th, d0: d }); d += r * th;
      cur = T2;
    }
    pushL(cur, pts[pts.length - 1]);
    const total = d;
    const at = (dd) => {
      dd = clamp(dd, 0, total);
      for (const sg of segs) {
        if (dd > sg.d0 + sg.len + 1e-9 && sg !== segs[segs.length - 1]) continue;
        const k = clamp((dd - sg.d0) / sg.len);
        if (sg.type === 'L') return { x: lerp(sg.a[0], sg.b[0], k), y: lerp(sg.a[1], sg.b[1], k), ang: Math.atan2(sg.b[1] - sg.a[1], sg.b[0] - sg.a[0]) };
        const a = sg.a0 + (sg.ccw ? -1 : 1) * sg.th * k;
        return { x: sg.c[0] + Math.cos(a) * sg.r, y: sg.c[1] + Math.sin(a) * sg.r, ang: a + (sg.ccw ? -Math.PI / 2 : Math.PI / 2) };
      }
      return { x: pts[0][0], y: pts[0][1], ang: 0 };
    };
    const locate = (p) => {
      for (const sg of segs) {
        if (sg.type !== 'L') continue;
        const dx = sg.b[0] - sg.a[0], dy = sg.b[1] - sg.a[1], k = ((p[0] - sg.a[0]) * dx + (p[1] - sg.a[1]) * dy) / (sg.len * sg.len);
        const qx = sg.a[0] + dx * k, qy = sg.a[1] + dy * k;
        if (k >= -1e-6 && k <= 1 + 1e-6 && Math.hypot(qx - p[0], qy - p[1]) < 1e-3) return sg.d0 + k * sg.len;
      }
      throw new Error(`站点 ${p} 不在线路的直线段上（不能放在转角圆弧上）`);
    };
    /** 把 [d0, d1] 一段加进当前路径（不 stroke）。 */
    const trace = (ctx, d0 = 0, d1 = total) => {
      if (d1 <= d0) return;
      let started = false;
      for (const sg of segs) {
        const s0 = Math.max(d0, sg.d0), s1 = Math.min(d1, sg.d0 + sg.len);
        if (s1 <= s0) continue;
        const k0 = (s0 - sg.d0) / sg.len, k1 = (s1 - sg.d0) / sg.len;
        if (sg.type === 'L') {
          const x0 = lerp(sg.a[0], sg.b[0], k0), y0 = lerp(sg.a[1], sg.b[1], k0);
          if (!started) { ctx.moveTo(x0, y0); started = true; }
          ctx.lineTo(lerp(sg.a[0], sg.b[0], k1), lerp(sg.a[1], sg.b[1], k1));
        } else {
          const sgn = sg.ccw ? -1 : 1, aa = sg.a0 + sgn * sg.th * k0, ab = sg.a0 + sgn * sg.th * k1;
          if (!started) { ctx.moveTo(sg.c[0] + Math.cos(aa) * sg.r, sg.c[1] + Math.sin(aa) * sg.r); started = true; }
          ctx.arc(sg.c[0], sg.c[1], sg.r, aa, ab, sg.ccw);
        }
      }
    };
    return { pts, segs, total, at, locate, trace };
  };

  // ---------- 底图（格坐标，在 cam.apply 之后画） ----------
  /** 纸面：底色与很细的颗粒（屏幕坐标，按画幅缓存）。 */
  T.paper = (ctx, s) => {
    const cv = K.cached(`transit-paper:${s.W}x${s.H}`, s.W, s.H, (g, W, H) => {
      g.fillStyle = C.paper; g.fillRect(0, 0, W, H);
      const r = wk.rng(17), N = Math.round((W * H) / 90);
      for (let i = 0; i < N; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(120,110,90,0.05)'; g.fillRect(r() * W, r() * H, 1 + r(), 1 + r()); }
    });
    ctx.drawImage(cv, 0, 0, s.W, s.H);
  };
  /** 图框：整张图外的一圈细线与四角短刻度。 */
  T.frame = (ctx, { x0, y0, x1, y1, k = 1 } = {}) => {
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = clamp(k); ctx.strokeStyle = C.frame; ctx.lineWidth = 0.035;
    const e = wk.ease.cubicOut(clamp(k)), w = (x1 - x0) * e, h = (y1 - y0) * e, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    ctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
    ctx.lineWidth = 0.07; const c = 0.6;
    for (const [x, y, sx, sy] of [[cx - w / 2, cy - h / 2, 1, 1], [cx + w / 2, cy - h / 2, -1, 1], [cx + w / 2, cy + h / 2, -1, -1], [cx - w / 2, cy + h / 2, 1, -1]]) { ctx.beginPath(); ctx.moveTo(x + sx * c, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * c); ctx.stroke(); }
    ctx.restore();
  };
  /** 河：沿一条线路几何画浅蓝宽带（带一圈稍深的岸线），k 从上游往下游展开；name 写在 nameAt 处。 */
  T.river = (ctx, rt, { k = 1, width = 1.0, name, nameAt } = {}) => {
    if (k <= 0) return;
    const d1 = rt.total * wk.ease.sineInOut(clamp(k));
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); rt.trace(ctx, 0, d1); ctx.strokeStyle = C.riverEdge; ctx.lineWidth = width + 0.08; ctx.stroke();
    ctx.beginPath(); rt.trace(ctx, 0, d1); ctx.strokeStyle = C.river; ctx.lineWidth = width; ctx.stroke();
    ctx.restore();
    if (name && nameAt) T.label(ctx, name, nameAt[0], nameAt[1], 'c', { size: S.label * 0.9, color: C.riverText, k: clamp((k - 0.7) / 0.3), halo: false, tracking: 0.4 });
  };
  /** 公园：浅绿圆角块，左上写名字。 */
  T.park = (ctx, [x0, y0, x1, y1], { k = 1, name } = {}) => {
    if (k <= 0) return;
    const e = wk.ease.cubicOut(clamp(k)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, w = (x1 - x0) * lerp(0.9, 1, e), h = (y1 - y0) * lerp(0.9, 1, e);
    ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = C.park; ctx.strokeStyle = C.parkEdge; ctx.lineWidth = 0.05;
    ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 0.35); ctx.fill(); ctx.stroke(); ctx.restore();
    if (name) T.label(ctx, name, cx, cy, 'c', { size: S.label * 0.85, color: C.parkText, k: e, halo: false });
  };
  /** 片区名：很大、很淡的字。 */
  T.district = (ctx, name, x, y, { k = 1, size = 0.72 } = {}) => T.label(ctx, name, x, y, 'c', { size, color: C.district, weight: '700', k, halo: false, tracking: 0.25 });

  /**
   * 站名：统一字号；side 决定对齐——'n' 上方居中、's' 下方居中、'e' 右侧左对齐、'w' 左侧右对齐，'ne' 'nw' 'se' 'sw' 斜上 / 斜下，'c' 正中。
   * 文字带一圈纸色描边，压在线上也读得清。k 控制淡入与微移。
   */
  T.label = (ctx, text, x, y, side = 'n', { size = S.label, color = C.ink, weight = '500', k = 1, halo = true, off = S.gap, tracking = 0 } = {}) => {
    if (k <= 0) return;
    const e = wk.ease.cubicOut(clamp(k)), dirs = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0], ne: [0.75, -0.75], nw: [-0.75, -0.75], se: [0.75, 0.75], sw: [-0.75, 0.75], c: [0, 0] }, [dx, dy] = dirs[side];
    const px = x + dx * (off + S.width / 2), py = y + dy * (off + S.width / 2);
    ctx.save(); ctx.globalAlpha = e;
    ctx.font = wk.font(SANS, size * 64, weight);
    ctx.translate(px, py + (1 - e) * 0.12); ctx.scale(1 / 64, 1 / 64);
    ctx.textAlign = dx > 0.1 ? 'left' : dx < -0.1 ? 'right' : 'center';
    ctx.textBaseline = dy < -0.1 ? 'bottom' : dy > 0.1 ? 'top' : 'middle';
    if (tracking) { try { ctx.letterSpacing = `${tracking * size * 64}px`; } catch (_) { /* 旧浏览器没有 letterSpacing */ } }
    if (halo) { ctx.strokeStyle = C.paper; ctx.lineWidth = size * 64 * 0.28; ctx.lineJoin = 'round'; ctx.strokeText(text, 0, 0); }
    ctx.fillStyle = color; ctx.fillText(text, 0, 0);
    ctx.restore();
  };

  // ---------- 线路与车站（格坐标） ----------
  /**
   * 线路：从起点画到 head（格距离，缺省整条），可只画 [from, head]；alpha 用来压暗非行程的线；dot 为 true 时在画头处加一个白心圆点（「开」出来的车头）。
   */
  T.line = (ctx, rt, { color, head = rt.total, from = 0, width = S.width, alpha = 1, dot = false } = {}) => {
    if (head <= from) return;
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    ctx.beginPath(); rt.trace(ctx, from, head); ctx.stroke();
    if (dot && head < rt.total - 1e-6) {
      const p = rt.at(head);
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(p.x, p.y, width * 0.95, 0, TAU); ctx.fill();
      ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(p.x, p.y, width * 0.45, 0, TAU); ctx.fill();
    }
    ctx.restore();
  };
  /** 普通站：线上朝 side 一侧伸出的短刻度（与线同色）。k 控制伸出。 */
  T.tick = (ctx, rt, d, { color, side = 'n', k = 1, alpha = 1 } = {}) => {
    if (k <= 0) return;
    const p = rt.at(d), nx = -Math.sin(p.ang), ny = Math.cos(p.ang), dirs = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0], ne: [1, -1], nw: [-1, -1], se: [1, 1], sw: [-1, 1] };
    const [sx, sy] = dirs[side] || [0, -1], sg = nx * sx + ny * sy >= 0 ? 1 : -1, L = (S.width / 2 + S.tick) * wk.ease.cubicOut(clamp(k));
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = S.width * 0.62; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + nx * sg * L, p.y + ny * sg * L); ctx.stroke(); ctx.restore();
  };
  /** 终点站：横跨线的一道短杠（两边各伸出一点）。 */
  T.terminus = (ctx, rt, d, { color, k = 1, alpha = 1 } = {}) => {
    if (k <= 0) return;
    const p = rt.at(d), nx = -Math.sin(p.ang), ny = Math.cos(p.ang), L = (S.width / 2 + S.tick) * wk.ease.cubicOut(clamp(k));
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = S.width * 0.8;
    ctx.beginPath(); ctx.moveTo(p.x - nx * L, p.y - ny * L); ctx.lineTo(p.x + nx * L, p.y + ny * L); ctx.stroke(); ctx.restore();
  };
  /** 换乘站：白底黑圈的胶囊，dir 'h' 横放、'v' 竖放；k 时从 0.6 倍放大到位（不过冲）。 */
  T.interchange = (ctx, x, y, { dir = 'h', k = 1, scale = 1 } = {}) => {
    if (k <= 0) return;
    const e = wk.ease.cubicOut(clamp(k)), [L, Wd] = S.capsule, sc = lerp(0.6, 1, e) * scale, w = (dir === 'h' ? L : Wd) * sc, h = (dir === 'h' ? Wd : L) * sc;
    ctx.save(); ctx.globalAlpha = clamp(k * 3);
    ctx.fillStyle = 'rgba(34,37,43,0.12)'; ctx.beginPath(); ctx.roundRect(x - w / 2 + 0.04, y - h / 2 + 0.05, w, h, Math.min(w, h) / 2); ctx.fill();
    ctx.fillStyle = C.white; ctx.strokeStyle = C.ink; ctx.lineWidth = S.ring * sc;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, Math.min(w, h) / 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
  /**
   * 一条线的全部车站：stations = [{ name, at:[x,y], side, kind:'stop'|'end'|'x' }]；head 为线路画到的位置，站点在画头经过后依次出现。
   * kind 'x' 只画站名（胶囊另外用 interchange 画）。返回各站的 { d, name } 供行程用。
   */
  T.stations = (ctx, rt, stations, { color, head = rt.total, alpha = 1, labels = true, labelAlpha = 1 } = {}) => {
    const out = [];
    for (const st of stations) {
      const d = st.d ?? (st.d = rt.locate(st.at)), dt = Math.min(d, rt.total - 0.35), dl = Math.min(d + 0.15, rt.total - 0.9), kk = clamp((head - dt) / 0.35), kl = clamp((head - dl) / 0.9);
      out.push({ d, name: st.name });
      if (st.kind === 'end') T.terminus(ctx, rt, d, { color, k: kk, alpha });
      else if (st.kind !== 'x') T.tick(ctx, rt, d, { color, side: st.side, k: kk, alpha });
      if (labels && st.name) T.label(ctx, st.name, st.at[0], st.at[1], st.side, { weight: st.kind === 'end' || st.kind === 'x' ? '700' : '500', k: kl * labelAlpha, off: st.kind === 'x' ? S.capsule[0] * 0.55 : S.gap + S.tick });
    }
    return out;
  };
  /**
   * 行程：legs = [[线路, 起点 d, 终点 d, 颜色], …]，相邻两段之间在换乘站停 dwell 秒。在 [t0, t0 + 时长] 内以 speed 格/秒行进（每段首尾缓起缓停）。
   * 返回 { pos(t) → { x, y, color, leg, moving, arrive }, done(t) → [[线路, d0, d1, 颜色], …] 已经走过的部分, duration }。
   */
  T.journey = (legs, { t0 = 0, speed = 8, dwell = 0.4 } = {}) => {
    const durs = legs.map(([, a, b]) => Math.abs(b - a) / speed), starts = []; let acc = t0;
    durs.forEach((d, i) => { starts.push(acc); acc += d + (i < legs.length - 1 ? dwell : 0); });
    const end = acc;
    const legAt = (t) => { let i = 0; while (i < legs.length - 1 && t >= starts[i + 1]) i++; return i; };
    const prog = (t, i) => wk.ease.sineInOut(clamp((t - starts[i]) / durs[i]));
    return {
      duration: end - t0, end, starts,
      pos(t) {
        const i = legAt(t), [rt, a, b, color] = legs[i], k = prog(t, i), p = rt.at(lerp(a, b, k));
        return { x: p.x, y: p.y, color, leg: i, moving: k > 0 && k < 1, arrive: t >= starts[i] + durs[i] ? t - starts[i] - durs[i] : -1 };
      },
      done(t) { const out = []; for (let i = 0; i < legs.length; i++) { if (t < starts[i]) break; const [rt, a, b, color] = legs[i], k = prog(t, i); out.push([rt, Math.min(a, lerp(a, b, k)), Math.max(a, lerp(a, b, k)), color]); } return out; },
    };
  };
  /** 列车圆点：白心、线路色圈，外面一圈淡光；pulse 0..1 时扩散一圈（到站）。 */
  T.train = (ctx, { x, y, color, k = 1, pulse = 0, r = 0.3 } = {}) => {
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = clamp(k);
    const gr = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 2.6); gr.addColorStop(0, K.rgba(color, 0.35)); gr.addColorStop(1, K.rgba(color, 0));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, TAU); ctx.fill();
    if (pulse > 0 && pulse < 1) { ctx.strokeStyle = color; ctx.lineWidth = 0.06; ctx.globalAlpha = clamp(k) * (1 - pulse); ctx.beginPath(); ctx.arc(x, y, r * (1.2 + pulse * 2.4), 0, TAU); ctx.stroke(); ctx.globalAlpha = clamp(k); }
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(x, y, r * 0.48, 0, TAU); ctx.fill();
    ctx.restore();
  };

  // ---------- 界面卡片（屏幕像素） ----------
  function txt(ctx, str, x, y, o = {}) {
    ctx.font = wk.font(o.family || SANS, Math.round(o.size || 20), o.weight || '');
    ctx.fillStyle = o.color || C.ink; ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'middle';
    ctx.globalAlpha = o.alpha ?? 1; ctx.fillText(str, x, y); ctx.globalAlpha = 1;
    return ctx.measureText(str).width;
  }
  T.text = txt;
  const meas = (ctx, str, size, weight = '', family = SANS) => { ctx.font = wk.font(family, Math.round(size), weight); return ctx.measureText(str).width; };
  function card(ctx, s, x, y, w, h, e) {
    const u = s.u;
    ctx.save(); ctx.globalAlpha = e; ctx.shadowColor = 'rgba(34,37,43,0.12)'; ctx.shadowBlur = 18 * u; ctx.shadowOffsetY = 4 * u;
    ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.beginPath(); ctx.roundRect(x, y + (1 - e) * 10 * u, w, h, 10 * u); ctx.fill(); ctx.restore();
  }
  /** 标题卡：左上角，大标题 + 说明。 */
  T.title = (ctx, s, { x, y, title, sub, k = 1 } = {}) => {
    if (k <= 0) return;
    const u = s.u, e = wk.ease.cubicOut(clamp(k)), w = Math.max(meas(ctx, title, 32 * u, '700'), meas(ctx, sub || '', 16 * u)) + 48 * u;
    card(ctx, s, x, y, w, 92 * u, e);
    const dy = (1 - e) * 10 * u;
    txt(ctx, title, x + 24 * u, y + 36 * u + dy, { size: 32 * u, weight: '700', alpha: e });
    if (sub) txt(ctx, sub, x + 24 * u, y + 68 * u + dy, { size: 16 * u, color: C.sub, alpha: e });
  };
  /**
   * 图例：线路色条 + 名称 + 起止站；下面是「车站」「换乘站」「终点站」三个符号。lines = [{ name, color, from, to, k }]。
   */
  T.legend = (ctx, s, { x, y, lines = [], k = 1 } = {}) => {
    if (k <= 0) return;
    const u = s.u, e = wk.ease.cubicOut(clamp(k)), rowH = 40 * u, w = 440 * u, h = 64 * u + lines.length * rowH + 52 * u;
    const y0 = y - h;
    card(ctx, s, x, y0, w, h, e);
    txt(ctx, '图例', x + 22 * u, y0 + 30 * u, { size: 16 * u, weight: '700', color: C.sub, alpha: e });
    lines.forEach((ln, i) => {
      const a = e * clamp(ln.k ?? 1), yy = y0 + 64 * u + i * rowH + rowH / 2;
      // 还没画出来的线：灰色虚线占位，写「规划中」
      if ((ln.k ?? 1) < 1) {
        const b = e * (1 - clamp(ln.k ?? 1));
        ctx.save(); ctx.globalAlpha = b; ctx.strokeStyle = C.faint; ctx.lineWidth = 3 * u; ctx.setLineDash([8 * u, 6 * u]); ctx.beginPath(); ctx.moveTo(x + 22 * u, yy); ctx.lineTo(x + 78 * u, yy); ctx.stroke(); ctx.restore();
        txt(ctx, ln.name, x + 92 * u, yy + 1 * u, { size: 19 * u, weight: '700', color: C.faint, alpha: b });
        txt(ctx, '规划中', x + 172 * u, yy + 1 * u, { size: 17 * u, color: C.faint, alpha: b });
      }
      ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = ln.color; ctx.fillRect(x + 22 * u, yy - 7 * u, 56 * u * wk.ease.cubicOut(clamp(ln.k ?? 1)), 14 * u); ctx.restore();
      txt(ctx, ln.name, x + 92 * u, yy + 1 * u, { size: 19 * u, weight: '700', alpha: a });
      txt(ctx, `${ln.from} — ${ln.to}`, x + 172 * u, yy + 1 * u, { size: 17 * u, color: C.sub, alpha: a });
    });
    // 符号
    const sy = y0 + h - 30 * u; let sx = x + 22 * u;
    ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = C.sub;
    ctx.fillRect(sx, sy - 4 * u, 34 * u, 8 * u); ctx.fillRect(sx + 14 * u, sy - 12 * u, 6 * u, 8 * u); ctx.restore();
    sx += 44 * u; sx += txt(ctx, '车站', sx, sy, { size: 15 * u, color: C.sub, alpha: e }) + 22 * u;
    ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = C.white; ctx.strokeStyle = C.ink; ctx.lineWidth = 2.6 * u; ctx.beginPath(); ctx.roundRect(sx, sy - 9 * u, 34 * u, 18 * u, 9 * u); ctx.fill(); ctx.stroke(); ctx.restore();
    sx += 44 * u; sx += txt(ctx, '换乘站', sx, sy, { size: 15 * u, color: C.sub, alpha: e }) + 22 * u;
    ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = C.sub; ctx.fillRect(sx, sy - 4 * u, 26 * u, 8 * u); ctx.fillRect(sx + 22 * u, sy - 12 * u, 6 * u, 24 * u); ctx.restore();
    sx += 38 * u; txt(ctx, '终点站', sx, sy, { size: 15 * u, color: C.sub, alpha: e });
  };
  /** 指北针：细圈加箭头与 N。 */
  T.compass = (ctx, s, { x, y, k = 1 } = {}) => {
    if (k <= 0) return;
    const u = s.u, R = 20 * u, e = clamp(k);
    ctx.save(); ctx.globalAlpha = e; ctx.strokeStyle = C.sub; ctx.lineWidth = 1.4 * u; ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.stroke();
    ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(x, y - R * 0.9); ctx.lineTo(x + R * 0.38, y + R * 0.4); ctx.lineTo(x, y + R * 0.15); ctx.lineTo(x - R * 0.38, y + R * 0.4); ctx.closePath(); ctx.fill(); ctx.restore();
    txt(ctx, 'N', x, y - R - 12 * u, { size: 14 * u, family: NUM, weight: '700', color: C.ink, align: 'center', alpha: e });
  };
  /** 「示意」角标：右上角深色小牌，全片不撤。 */
  T.sample = (ctx, s, text = '示意') => {
    const u = s.u, w = 70 * u, h = 34 * u, x = s.W - 36 * u - w, y = 30 * u;
    ctx.save(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.roundRect(x, y, w, h, 8 * u); ctx.fill(); ctx.restore();
    txt(ctx, text, x + w / 2, y + h / 2 + 1 * u, { size: 18 * u, weight: '700', color: '#FFFFFF', align: 'center' });
  };
  /**
   * 行程卡：起点 → 终点，中间几段彩色小条（每段一条线），下面一行说明。legs = [{ color, name }]。
   */
  T.tripCard = (ctx, s, { x, y, from, to, legs = [], note, k = 1, progress = 1 } = {}) => {
    if (k <= 0) return;
    const u = s.u, e = wk.ease.cubicOut(clamp(k)), w = 470 * u, h = 132 * u, dy = (1 - e) * 10 * u;
    card(ctx, s, x - w, y - h, w, h, e);
    const x0 = x - w + 24 * u, y0 = y - h + dy;
    txt(ctx, '行程', x0, y0 + 28 * u, { size: 15 * u, weight: '700', color: C.sub, alpha: e });
    const fw = txt(ctx, from, x0, y0 + 62 * u, { size: 22 * u, weight: '700', alpha: e });
    txt(ctx, to, x - 24 * u, y0 + 62 * u, { size: 22 * u, weight: '700', align: 'right', alpha: e });
    const tw = meas(ctx, to, 22 * u, '700'), bx0 = x0 + fw + 16 * u, bx1 = x - 24 * u - tw - 16 * u, n = legs.length, gap = 8 * u, bw = (bx1 - bx0 - gap * (n - 1)) / n;
    legs.forEach((lg, i) => {
      const bx = bx0 + i * (bw + gap), kk = clamp(progress * n - i);
      ctx.save(); ctx.globalAlpha = e * 0.25; ctx.fillStyle = lg.color; ctx.fillRect(bx, y0 + 56 * u, bw, 12 * u); ctx.globalAlpha = e; ctx.fillRect(bx, y0 + 56 * u, bw * kk, 12 * u); ctx.restore();
      if (i < n - 1) { ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = C.white; ctx.strokeStyle = C.ink; ctx.lineWidth = 2 * u; ctx.beginPath(); ctx.roundRect(bx + bw - 2 * u, y0 + 52 * u, gap + 4 * u, 20 * u, 4 * u); ctx.fill(); ctx.stroke(); ctx.restore(); }
      txt(ctx, lg.name, bx + bw / 2, y0 + 86 * u, { size: 13 * u, color: C.sub, align: 'center', alpha: e });
    });
    if (note) txt(ctx, note, x0, y0 + 112 * u, { size: 15 * u, color: C.sub, alpha: e });
  };
})();
