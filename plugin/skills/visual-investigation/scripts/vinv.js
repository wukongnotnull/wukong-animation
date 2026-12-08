/* 视觉调查 · 风格积木 —— 挂在 wk.vinv 下。依赖 wk.c2d。
 * 开源调查报道式的画面分析界面：深灰工作台上一块「素材视窗」，里面是代码画的航拍示意画面（楼顶、街道、树、车、风筝），
 * 上面叠细线分析标注——角框选、编号标签、方位线与角度、测距线、视线锥、对应点连线、放大镜、交汇误差椭圆；
 * 下方是带缩略图的时间轴（播放头、关键帧），右侧是素材与标注列表。
 * 坐标：素材画面用「素材单位」（FW × FH = 1600 × 900），由 cam 映射到屏幕；标注一律画在屏幕坐标上（线宽、字号不随推拉变），
 * 屏幕上的长度都已乘 s.u。随机只来自传入的 seed。
 */
(function () {
  'use strict';
  const K = wk.c2d;
  const I = (wk.vinv = {});
  const TAU = Math.PI * 2, SANS = 'Noto Sans SC', MONO = 'JetBrains Mono';

  /** 色板（STYLE.md「2. 色彩」） */
  I.palette = {
    desk: '#15181C', panel: '#1D2127', panelHi: '#252A31', rule: '#353B44', grid: '#2B3038',
    text: '#E8EBEE', dim: '#8C949E', faint: '#5A626C', white: '#FFFFFF',
    cyan: '#35D2E2', cyanDim: '#1B6E78', red: '#F0544B', redDim: '#7A2C29',
    // 素材画面（航拍示意）：压低饱和度，让标注跳出来
    asphalt: '#4A4F55', asphaltDark: '#3F444A', curb: '#8E9195', walk: '#7F8387', court: '#6D726E',
    grass: '#5F7651', grassDark: '#52684A', tree: '#4C6544', treeHi: '#6C8560', water: '#5B7484',
    roofs: ['#8F8B84', '#A29A8D', '#7E8790', '#9C9F9A', '#B1A895', '#857C74', '#94A0A6', '#A7A39B'],
    lane: '#D9D6CC', laneY: '#CDBB7A', shadow: 'rgba(12,16,22,0.42)', kite: '#F2A43A', kiteDark: '#C9702A', kiteTail: '#E9E2D2',
  };
  const P = I.palette;
  I.FW = 1600; I.FH = 900;
  I.fonts = { sans: SANS, mono: MONO };

  // ---------- 小工具 ----------
  const lerp = (a, b, k) => a + (b - a) * k;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  function poly(g, pts) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); }
  function area(pts) { let a = 0; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length]; a += x0 * y1 - x1 * y0; } return a / 2; }
  function txt(ctx, str, x, y, o = {}) {
    ctx.font = wk.font(o.family || SANS, Math.round(o.size || 20), o.weight || '');
    ctx.fillStyle = o.color || P.text; ctx.textAlign = o.align || 'left'; ctx.textBaseline = o.base || 'middle';
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.fillText(str, x, y); ctx.globalAlpha = 1;
    return ctx.measureText(str).width;
  }
  function measure(ctx, str, size, family = SANS, weight = '') { ctx.font = wk.font(family, Math.round(size), weight); return ctx.measureText(str).width; }
  I.text = txt;
  I.measureText = measure;
  /** 时间码：footage 秒 → "14:02:10:12"（帧位按 30fps）。base 为小时与分钟。 */
  I.tc = (sec, base = [14, 2]) => {
    const tot = base[0] * 3600 + base[1] * 60 + Math.max(0, sec), h = Math.floor(tot / 3600), m = Math.floor((tot % 3600) / 60), ss = Math.floor(tot % 60), f = Math.floor((tot % 1) * 30);
    const p2 = (n) => String(n).padStart(2, '0');
    return `${p2(h)}:${p2(m)}:${p2(ss)}:${p2(f)}`;
  };
  /** 方位角（度，正北为 0，顺时针）：从 a 指向 b，素材画面上方为北。 */
  I.bearing = (a, b) => ((Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI + 360) % 360;
  /** 两条直线（点 + 方向）的交点。 */
  I.intersect = (p1, d1, p2, d2) => {
    const den = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(den) < 1e-9) return null;
    const t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den;
    return [p1[0] + d1[0] * t, p1[1] + d1[1] * t];
  };

  // ---------- 版面 ----------
  /** 工作台版面：顶栏 bar、素材视窗 view、侧栏 side、时间轴 tl（屏幕像素）。竖屏时侧栏移到视窗下方。 */
  I.layout = (s) => {
    const u = s.u, W = s.W, H = s.H;
    if (s.orientation === 'portrait') {
      const m = 24 * u, bar = { x: 0, y: 0, w: W, h: 72 * u };
      const view = { x: m, y: bar.h + 16 * u, w: W - 2 * m, h: Math.round((W - 2 * m) * 1.05) };
      const tl = { x: m, y: H - m - 250 * u, w: W - 2 * m, h: 250 * u };
      const side = { x: m, y: view.y + view.h + 16 * u, w: W - 2 * m, h: tl.y - 16 * u - (view.y + view.h + 16 * u) };
      return { bar, view, side, tl, portrait: true };
    }
    const m = 32 * u, bar = { x: 0, y: 0, w: W, h: 64 * u };
    const tl = { x: m, y: H - 24 * u - 196 * u, w: W - 2 * m, h: 196 * u };
    const top = bar.h + 18 * u, sideW = 500 * u;
    const view = { x: m, y: top, w: W - 2 * m - sideW - 20 * u, h: tl.y - 18 * u - top };
    const side = { x: view.x + view.w + 20 * u, y: top, w: sideW, h: view.h };
    return { bar, view, side, tl, portrait: false };
  };
  /** 视窗分屏：k 0→1 分隔条从右边（竖长的视窗从下边）滑到正中。返回 [左/上, 右/下] 两个矩形（gap 为分隔条宽）。 */
  I.split = (rect, k, gap = 6) => {
    if (rect.h > rect.w) {
      const hl = lerp(rect.h, (rect.h - gap) / 2, k), g = gap * k;
      return [{ x: rect.x, y: rect.y, w: rect.w, h: hl }, { x: rect.x, y: rect.y + hl + g, w: rect.w, h: rect.h - hl - g }];
    }
    const wl = lerp(rect.w, (rect.w - gap) / 2, k), g = gap * k;
    return [{ x: rect.x, y: rect.y, w: wl, h: rect.h }, { x: rect.x + wl + g, y: rect.y, w: rect.w - wl - g, h: rect.h }];
  };

  // ---------- 机位 ----------
  /**
   * 素材机位：在 rect 里看素材上的 (cx, cy)，放大 zoom 倍（zoom 1 时素材铺满 rect），rot 为画面旋转（弧度）。
   * 返回 { map(p) 素材→屏幕, apply(ctx), scale 每素材单位多少像素, rect, rot }。
   */
  I.cam = (rect, v = {}) => {
    const cx = v.cx ?? I.FW / 2, cy = v.cy ?? I.FH / 2, zoom = v.zoom ?? 1, rot = v.rot ?? 0;
    const sc = Math.max(rect.w / I.FW, rect.h / I.FH) * zoom, ox = rect.x + rect.w / 2, oy = rect.y + rect.h / 2, c = Math.cos(rot), sn = Math.sin(rot);
    return {
      rect, cx, cy, zoom, rot, scale: sc,
      map: (p) => { const dx = (p[0] - cx) * sc, dy = (p[1] - cy) * sc; return [ox + dx * c - dy * sn, oy + dx * sn + dy * c]; },
      apply(ctx) { ctx.translate(ox, oy); ctx.rotate(rot); ctx.scale(sc, sc); ctx.translate(-cx, -cy); },
    };
  };
  /** 两组机位之间插值（zoom 按比例）。 */
  I.blend = (a, b, k) => ({ cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)), rot: lerp(a.rot || 0, b.rot || 0, k) });
  /** 机位序列：moves = [[到达时刻, 起步时刻, 机位], …]，按 sineInOut 依次移动。 */
  I.path = (moves, t) => {
    let v = moves[0][2];
    for (let i = 1; i < moves.length; i++) { const [end, start, to] = moves[i]; v = I.blend(v, to, wk.ease.sineInOut(wk.seg(t, start, end))); }
    return v;
  };
  /** 只在矩形里画。 */
  I.clip = (ctx, r, fn) => { ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip(); fn(ctx); ctx.restore(); };
  /** 在机位里画素材：clip 到视窗，变换到素材坐标后调用 draw(ctx, cam)。 */
  I.shoot = (ctx, cam, draw) => I.clip(ctx, cam.rect, (c) => { c.fillStyle = P.desk; c.fillRect(cam.rect.x, cam.rect.y, cam.rect.w, cam.rect.h); cam.apply(c); draw(c, cam); });

  // ---------- 素材画面（素材单位） ----------
  /** 静止的素材层：按 2.2 倍 s.u 分辨率缓存（推近到 2.5 倍仍清楚）。draw(g) 在素材坐标里画。返回 { canvas, draw(ctx) }。 */
  I.still = (key, s, draw) => {
    const res = 2.2 * s.u;
    const cv = K.cached(`vinv-still:${key}:${res.toFixed(3)}`, Math.ceil(I.FW * res), Math.ceil(I.FH * res), (g) => { g.scale(res, res); draw(g); });
    return { canvas: cv, draw(ctx) { ctx.drawImage(cv, 0, 0, I.FW, I.FH); } };
  };
  /** 小缩略图（时间轴、素材卡片）：w × h 像素，draw(g) 在素材坐标里画（整幅素材缩进去）。 */
  I.thumb = (key, w, h, draw) => K.cached(`vinv-thumb:${key}:${Math.round(w)}x${Math.round(h)}`, Math.max(2, Math.round(w)), Math.max(2, Math.round(h)), (g, W, H) => {
    const sc = Math.max(W / I.FW, H / I.FH); g.translate(W / 2, H / 2); g.scale(sc, sc); g.translate(-I.FW / 2, -I.FH / 2); draw(g);
  });

  /** 地面：底色加细颗粒与低频斑驳。 */
  I.ground = (g, { color = P.court, seed = 1, x = 0, y = 0, w = I.FW, h = I.FH } = {}) => {
    const r = wk.rng(seed), n = wk.noise(seed);
    g.fillStyle = color; g.fillRect(x, y, w, h);
    for (let i = 0; i < 90; i++) { const px = x + r() * w, py = y + r() * h, rr = 30 + r() * 90, m = n.fbm2(px / 300, py / 300, 2); g.fillStyle = m > 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.035)'; g.beginPath(); g.ellipse(px, py, rr, rr * 0.7, r() * 3, 0, TAU); g.fill(); }
    const N = Math.round((w * h) / 160);
    for (let i = 0; i < N; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'; g.fillRect(x + r() * w, y + r() * h, 0.8 + r() * 1.2, 0.8 + r() * 1.2); }
  };
  /** 一块地：多边形填色（街区、人行道、草地、水面），可带细颗粒。 */
  I.lot = (g, pts, { color = P.walk, grain = 0, seed = 1, edge } = {}) => {
    g.save(); poly(g, pts); g.fillStyle = color; g.fill();
    if (grain) {
      g.clip(); const r = wk.rng(seed); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      const N = Math.round(((x1 - x0) * (y1 - y0) * grain) / 40);
      for (let i = 0; i < N; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'; const rr = 0.6 + r() * 1.6; g.fillRect(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), rr, rr); }
    }
    g.restore();
    if (edge) { poly(g, pts); g.strokeStyle = edge; g.lineWidth = 1.2; g.stroke(); }
  };
  /** 直路：从 a 到 b，宽 w；路缘、车道虚线、可选中心双黄线。 */
  I.road = (g, a, b, { w = 60, lanes = 2, center = true, seed = 1 } = {}) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx), r = wk.rng(seed);
    g.save(); g.translate(a[0], a[1]); g.rotate(ang);
    g.fillStyle = P.curb; g.fillRect(0, -w / 2 - 3, L, w + 6);
    g.fillStyle = P.asphalt; g.fillRect(0, -w / 2, L, w);
    // 车辙与补丁
    for (let i = 0; i < L / 40; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.035)'; g.fillRect(r() * L, -w / 2 + r() * w, 10 + r() * 40, 2 + r() * 6); }
    g.fillStyle = 'rgba(0,0,0,0.12)'; for (const f of [-0.25, 0.25]) g.fillRect(0, f * w - 2, L, 4);
    g.strokeStyle = P.lane; g.lineWidth = 1.6; g.setLineDash([14, 12]);
    for (let i = 1; i < lanes; i++) { if (center && i === lanes / 2) continue; const y = -w / 2 + (w * i) / lanes; g.beginPath(); g.moveTo(0, y); g.lineTo(L, y); g.stroke(); }
    g.setLineDash([]);
    if (center) { g.strokeStyle = P.laneY; g.lineWidth = 1.4; for (const o of [-1.6, 1.6]) { g.beginPath(); g.moveTo(0, o); g.lineTo(L, o); g.stroke(); } }
    g.restore();
  };
  /** 斑马线：中心 (x, y)，沿路方向 ang，横跨宽度 w，条纹长 len。 */
  I.zebra = (g, x, y, w, len, ang = 0) => {
    g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = 'rgba(226,224,216,0.82)';
    for (let i = -w / 2 + 3; i < w / 2 - 3; i += 7) g.fillRect(-len / 2, i, len, 4);
    g.restore();
  };
  /** 路口铺面：一块方形沥青盖住路缘。 */
  I.junction = (g, x, y, w, h) => { g.fillStyle = P.asphalt; g.fillRect(x - w / 2, y - h / 2, w, h); g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(x - w / 2 + 6, y - h / 2 + 6, w - 12, h - 12); };

  const SUN = [0.55, 0.42], LEAN = [0.02, -0.14];
  /**
   * 楼：底面多边形 pts，高 h（素材单位）。画投影（朝右下）、朝南与朝东的墙、楼顶（女儿墙、楼顶设备）。
   * items：[{ type: 'tank'|'stair'|'ac'|'vent'|'solar'|'plants', x, y, w?, h?, r? }]（x、y 为楼顶包围盒的比例 0..1）；缺省按 seed 随机摆放。
   * 返回楼顶多边形（素材坐标）。
   */
  I.building = (g, pts, { h = 40, roof, seed = 1, items } = {}) => {
    const r = wk.rng(seed);
    roof = roof || P.roofs[(seed * 7) % P.roofs.length];
    const S = [SUN[0] * h, SUN[1] * h], Lv = [LEAN[0] * h, LEAN[1] * h];
    const top = pts.map(([x, y]) => [x + Lv[0], y + Lv[1]]);
    // 投影：每条边扫出的四边形 + 平移后的底面，统一成同向再一次填充（nonzero 合并，不叠深）
    g.beginPath();
    const addPoly = (q) => { const qq = area(q) < 0 ? q.slice().reverse() : q; qq.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; addPoly([a, b, [b[0] + S[0], b[1] + S[1]], [a[0] + S[0], a[1] + S[1]]]); }
    addPoly(pts.map(([x, y]) => [x + S[0], y + S[1]]));
    g.fillStyle = P.shadow; g.fill('nonzero');
    // 墙：朝南（下）与朝东（右）的边看得见
    const ccw = area(pts) > 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      let nx = b[1] - a[1], ny = -(b[0] - a[0]); if (!ccw) { nx = -nx; ny = -ny; }
      // 屏幕坐标 y 向下：ccw（面积为正）时 (dy, -dx) 指向外侧
      const len = Math.hypot(nx, ny) || 1; nx /= len; ny /= len;
      if (ny < 0.2 && nx < 0.2) continue;
      g.fillStyle = shade(roof, ny > 0.5 ? -0.38 : -0.5);
      poly(g, [a, b, top[(i + 1) % pts.length], top[i]]); g.fill();
      // 楼层线
      g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 0.8;
      for (let f = 1; f < h / 12; f++) { const k = (f * 12) / h; g.beginPath(); g.moveTo(a[0] + Lv[0] * k, a[1] + Lv[1] * k); g.lineTo(b[0] + Lv[0] * k, b[1] + Lv[1] * k); g.stroke(); }
    }
    // 楼顶
    poly(g, top); g.fillStyle = roof; g.fill();
    g.save(); poly(g, top); g.clip();
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of top) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(0,0,0,0.08)');
    g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    const N = Math.round(((x1 - x0) * (y1 - y0)) / 30);
    for (let i = 0; i < N; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)'; g.fillRect(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 1 + r(), 1 + r()); }
    // 女儿墙：外沿深线 + 内侧亮线
    poly(g, top); g.strokeStyle = shade(roof, -0.3); g.lineWidth = 3; g.stroke();
    g.strokeStyle = shade(roof, 0.22); g.lineWidth = 1; g.beginPath();
    const cxp = (x0 + x1) / 2, cyp = (y0 + y1) / 2;
    top.forEach(([x, y], i) => { const ix = x + Math.sign(cxp - x) * 3.2, iy = y + Math.sign(cyp - y) * 3.2; i ? g.lineTo(ix, iy) : g.moveTo(ix, iy); }); g.closePath(); g.stroke();
    const bw = x1 - x0, bh = y1 - y0;
    const list = items || autoItems(r, bw, bh);
    for (const it of list) roofItem(g, it, x0 + it.x * bw, y0 + it.y * bh, roof);
    g.restore();
    return top;
  };
  function autoItems(r, bw, bh) {
    const out = [], n = Math.max(1, Math.round((bw * bh) / 5200));
    for (let i = 0; i < n; i++) {
      const p = r();
      out.push({ type: p < 0.45 ? 'ac' : p < 0.7 ? 'vent' : p < 0.85 ? 'tank' : 'stair', x: 0.15 + r() * 0.7, y: 0.18 + r() * 0.64 });
    }
    return out;
  }
  function roofItem(g, it, x, y, roof) {
    const sh = (fn) => { g.save(); g.translate(2.6, 2); g.fillStyle = 'rgba(0,0,0,0.3)'; fn(); g.restore(); };
    if (it.type === 'ac') {
      const w = it.w || 12, h = it.h || 8;
      sh(() => g.fillRect(x - w / 2, y - h / 2, w, h));
      g.fillStyle = '#C9CCCD'; g.fillRect(x - w / 2, y - h / 2, w, h);
      g.strokeStyle = '#7C8184'; g.lineWidth = 0.8; g.beginPath(); g.arc(x + w * 0.18, y, h * 0.32, 0, TAU); g.stroke();
      g.beginPath(); g.moveTo(x - w * 0.4, y - h * 0.2); g.lineTo(x - w * 0.1, y - h * 0.2); g.moveTo(x - w * 0.4, y + h * 0.15); g.lineTo(x - w * 0.1, y + h * 0.15); g.stroke();
    } else if (it.type === 'vent') {
      const rr = it.r || 3.2;
      sh(() => { g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); });
      g.fillStyle = '#6F7478'; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); g.fillStyle = '#3E4245'; g.beginPath(); g.arc(x, y, rr * 0.5, 0, TAU); g.fill();
    } else if (it.type === 'tank') {
      const rr = it.r || 9;
      g.save(); g.translate(5, 4); g.fillStyle = 'rgba(0,0,0,0.32)'; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); g.restore();
      const gr = g.createRadialGradient(x - rr * 0.35, y - rr * 0.35, rr * 0.1, x, y, rr); gr.addColorStop(0, '#D8DADB'); gr.addColorStop(1, '#8C9194');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill();
      g.strokeStyle = '#6E7376'; g.lineWidth = 0.8; g.beginPath(); g.arc(x, y, rr * 0.62, 0, TAU); g.stroke(); g.beginPath(); g.arc(x, y, rr * 0.18, 0, TAU); g.stroke();
    } else if (it.type === 'stair') {
      const w = it.w || 26, h = it.h || 18;
      g.save(); g.translate(6, 4.5); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - w / 2, y - h / 2, w, h); g.restore();
      g.fillStyle = shade(roof, -0.12); g.fillRect(x - w / 2, y - h / 2, w, h);
      g.fillStyle = shade(roof, 0.12); g.fillRect(x - w / 2 + 2, y - h / 2 + 2, w - 4, h - 4);
      g.fillStyle = '#5A4E44'; g.fillRect(x - w * 0.18, y + h / 2 - 1.5, w * 0.36, 2.5);
    } else if (it.type === 'solar') {
      const w = it.w || 40, h = it.h || 22;
      g.save(); g.translate(2.5, 2); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - w / 2, y - h / 2, w, h); g.restore();
      g.fillStyle = '#2F3D52'; g.fillRect(x - w / 2, y - h / 2, w, h);
      g.strokeStyle = '#7E93AE'; g.lineWidth = 0.6;
      for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x - w / 2 + (w * i) / 5, y - h / 2); g.lineTo(x - w / 2 + (w * i) / 5, y + h / 2); g.stroke(); }
      g.beginPath(); g.moveTo(x - w / 2, y); g.lineTo(x + w / 2, y); g.stroke();
    } else if (it.type === 'plants') {
      const w = it.w || 30, r2 = wk.rng(Math.round(x * 13 + y * 7));
      for (let i = 0; i < 5; i++) { const px = x - w / 2 + (w * i) / 4, py = y + (r2() - 0.5) * 3; g.fillStyle = '#7A5A44'; g.beginPath(); g.arc(px, py, 3.2, 0, TAU); g.fill(); g.fillStyle = i % 2 ? '#6E8E5A' : '#5C7C4C'; g.beginPath(); g.arc(px - 0.4, py - 0.4, 2.6, 0, TAU); g.fill(); }
    }
  }
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  }
  I.shade = shade;
  /** 树：投影 + 几团树冠（左上亮、右下暗）。 */
  I.tree = (g, x, y, rr, seed = 1) => {
    const r = wk.rng(seed);
    g.fillStyle = 'rgba(12,16,22,0.38)'; g.beginPath(); g.ellipse(x + rr * 0.7, y + rr * 0.55, rr * 1.05, rr * 0.95, 0.5, 0, TAU); g.fill();
    const blobs = 5 + ((r() * 3) | 0);
    for (let i = 0; i < blobs; i++) { const a = r() * TAU, d = rr * 0.45 * r(); g.fillStyle = i < 2 ? P.grassDark : P.tree; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, rr * (0.5 + r() * 0.25), 0, TAU); g.fill(); }
    for (let i = 0; i < 4; i++) { const a = Math.PI * 1.25 + (r() - 0.5) * 1.4, d = rr * (0.2 + r() * 0.3); g.fillStyle = P.treeHi; g.globalAlpha = 0.55; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, rr * (0.22 + r() * 0.15), 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  };
  /** 车（俯视）：中心 (x, y)，车头朝 ang；len 车长。 */
  I.car = (g, x, y, ang, color = '#B8BCC0', len = 22) => {
    const w = len * 0.46;
    g.save(); g.translate(x, y); g.rotate(ang);
    g.fillStyle = 'rgba(10,14,20,0.4)'; g.beginPath(); g.roundRect(-len / 2 + 2, -w / 2 + 2, len, w, 3); g.fill();
    g.fillStyle = color; g.beginPath(); g.roundRect(-len / 2, -w / 2, len, w, 3.2); g.fill();
    g.fillStyle = '#2A3036'; g.beginPath(); g.roundRect(len * 0.08, -w * 0.38, len * 0.18, w * 0.76, 1.5); g.fill();
    g.beginPath(); g.roundRect(-len * 0.36, -w * 0.36, len * 0.12, w * 0.72, 1.5); g.fill();
    g.fillStyle = shade(color.startsWith('#') ? color : '#B8BCC0', 0.18); g.fillRect(-len * 0.22, -w * 0.34, len * 0.28, w * 0.68);
    g.restore();
  };
  /** 行人（俯视的一个小点和影子）。 */
  I.walker = (g, x, y, color = '#D9D2C4') => {
    g.fillStyle = 'rgba(10,14,20,0.4)'; g.beginPath(); g.ellipse(x + 3, y + 2.4, 3, 2, 0.6, 0, TAU); g.fill();
    g.fillStyle = color; g.beginPath(); g.arc(x, y, 2.4, 0, TAU); g.fill();
  };
  /**
   * 风筝（俯视）：菱形骨架与尾巴，地面上一块远远的投影。ang 为风筝头朝向；ft 为素材时间（尾巴摆动）。
   * 返回风筝中心。
   */
  I.kite = (g, x, y, { ang = -Math.PI / 2, size = 26, ft = 0, color = P.kite, shadow = [70, 54] } = {}) => {
    const shape = (dx, dy, sc) => { g.save(); g.translate(x + dx, y + dy); g.rotate(ang + Math.PI / 2); g.scale(sc, sc); g.beginPath(); g.moveTo(0, -size); g.lineTo(size * 0.62, -size * 0.18); g.lineTo(0, size * 0.9); g.lineTo(-size * 0.62, -size * 0.18); g.closePath(); };
    // 投影
    shape(shadow[0], shadow[1], 0.92); g.fillStyle = 'rgba(12,16,22,0.22)'; g.fill(); g.restore();
    // 尾巴：从下角拖出一条摆动的线，带三个小蝴蝶结
    g.save(); g.translate(x, y); g.rotate(ang + Math.PI / 2);
    const pts = [];
    for (let i = 0; i <= 16; i++) { const k = i / 16; pts.push([Math.sin(ft * 5.2 - k * 5.5) * size * 0.32 * k, size * 0.9 + k * size * 2.6]); }
    g.strokeStyle = P.kiteTail; g.lineWidth = 1.4; g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px, py) : g.moveTo(px, py))); g.stroke();
    for (const i of [5, 10, 15]) { const [px, py] = pts[i]; g.fillStyle = i === 10 ? P.kiteDark : P.kiteTail; g.beginPath(); g.moveTo(px, py); g.lineTo(px - 5, py - 3); g.lineTo(px - 5, py + 3); g.closePath(); g.moveTo(px, py); g.lineTo(px + 5, py - 3); g.lineTo(px + 5, py + 3); g.closePath(); g.fill(); }
    g.restore();
    // 风筝面：左右两半深浅、骨架
    g.save(); g.translate(x, y); g.rotate(ang + Math.PI / 2);
    g.fillStyle = color; g.beginPath(); g.moveTo(0, -size); g.lineTo(size * 0.62, -size * 0.18); g.lineTo(0, size * 0.9); g.closePath(); g.fill();
    g.fillStyle = P.kiteDark; g.beginPath(); g.moveTo(0, -size); g.lineTo(-size * 0.62, -size * 0.18); g.lineTo(0, size * 0.9); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.arc(0, -size * 0.18, size * 0.17, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(60,40,20,0.75)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(0, -size); g.lineTo(0, size * 0.9); g.moveTo(-size * 0.62, -size * 0.18); g.lineTo(size * 0.62, -size * 0.18); g.stroke();
    g.restore();
    return [x, y];
  };
  /** 风筝线：从风筝 a 朝 b 方向的一段，越远越淡（只看得见靠近风筝的这一截）。 */
  I.kiteString = (g, a, b, { len = 150, sag = 6 } = {}) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
    const e = [a[0] + ux * len, a[1] + uy * len], m = [(a[0] + e[0]) / 2 - uy * sag, (a[1] + e[1]) / 2 + ux * sag];
    const gr = g.createLinearGradient(a[0], a[1], e[0], e[1]); gr.addColorStop(0, 'rgba(245,240,228,0.95)'); gr.addColorStop(1, 'rgba(245,240,228,0)');
    g.strokeStyle = gr; g.lineWidth = 1.2; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(m[0], m[1], e[0], e[1]); g.stroke();
  };
  /** 俯视的人：肩、头、举起的手和线轴。 */
  I.figure = (g, x, y, { ang = 0, color = '#C85A4A', size = 7 } = {}) => {
    g.save(); g.translate(x, y); g.rotate(ang);
    g.fillStyle = 'rgba(10,14,20,0.4)'; g.beginPath(); g.ellipse(size * 0.9, size * 0.7, size * 1.1, size * 0.55, 0.6, 0, TAU); g.fill();
    g.fillStyle = color; g.beginPath(); g.ellipse(0, 0, size, size * 0.55, 0, 0, TAU); g.fill();
    g.strokeStyle = color; g.lineWidth = size * 0.32; g.lineCap = 'round'; g.beginPath(); g.moveTo(size * 0.6, -size * 0.3); g.lineTo(size * 0.2, -size * 1.3); g.moveTo(-size * 0.6, -size * 0.3); g.lineTo(-size * 0.1, -size * 1.25); g.stroke();
    g.fillStyle = '#3A2C24'; g.beginPath(); g.arc(0, -size * 0.05, size * 0.42, 0, TAU); g.fill();
    // 线轴：双手之间一个小圆盘，线从这里朝前方出去
    g.fillStyle = '#E7D7B8'; g.beginPath(); g.arc(size * 0.05, -size * 1.35, size * 0.42, 0, TAU); g.fill();
    g.strokeStyle = '#8A6A4A'; g.lineWidth = size * 0.12; g.beginPath(); g.arc(size * 0.05, -size * 1.35, size * 0.42, 0, TAU); g.stroke();
    g.fillStyle = '#8A6A4A'; g.beginPath(); g.arc(size * 0.05, -size * 1.35, size * 0.12, 0, TAU); g.fill();
    const sg = g.createLinearGradient(0, -size * 1.35, 0, -size * 6); sg.addColorStop(0, 'rgba(245,240,228,0.9)'); sg.addColorStop(1, 'rgba(245,240,228,0)');
    g.strokeStyle = sg; g.lineWidth = 0.6; g.beginPath(); g.moveTo(size * 0.05, -size * 1.35); g.lineTo(size * 0.05, -size * 6); g.stroke();
    g.restore();
  };

  // ---------- 分析标注（屏幕坐标） ----------
  /**
   * 框选：r = { x, y, w, h }。k 0→0.55 四个角框从中心扩开到位，0.55→1 细边框补全。
   * @param {{k?:number, color?:string, width?:number, corner?:number, fill?:number}} [o]
   */
  I.box = (ctx, s, r, { k = 1, color = P.cyan, width = 2, corner = 18, fill = 0 } = {}) => {
    if (k <= 0) return;
    const u = s.u, e = wk.ease.cubicOut(clamp(k / 0.55)), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    const w = lerp(r.w * 0.25, r.w, e), h = lerp(r.h * 0.25, r.h, e), x = cx - w / 2, y = cy - h / 2, c = Math.min(corner * u, w * 0.4, h * 0.4);
    ctx.save(); ctx.globalAlpha = clamp(k / 0.15);
    if (fill) { ctx.fillStyle = K.rgba(color, fill); ctx.fillRect(x, y, w, h); }
    ctx.strokeStyle = color; ctx.lineWidth = width * u; ctx.lineCap = 'square';
    ctx.beginPath();
    for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]]) { ctx.moveTo(px + sx * c, py); ctx.lineTo(px, py); ctx.lineTo(px, py + sy * c); }
    ctx.stroke();
    const k2 = clamp((k - 0.55) / 0.45);
    if (k2 > 0) { ctx.globalAlpha = 0.55 * k2; ctx.lineWidth = 1 * u; ctx.strokeRect(x, y, w, h); }
    ctx.restore();
  };
  /**
   * 编号标签：深底小牌，左边是点缀色编号块。(x, y) 为标签左下角（side 'top'）或左上角（'bottom'）；k 控制从左往右展开。
   * 返回标签矩形。
   */
  I.chip = (ctx, s, { x, y, num, text, color = P.cyan, k = 1, size = 20, side = 'top', align = 'left', ink } = {}) => {
    const u = s.u, fs = size * u, pad = 8 * u, nw = num != null ? measure(ctx, String(num), fs * 0.9, MONO, '700') + pad * 1.4 : 0;
    const tw = text ? measure(ctx, text, fs, SANS, '500') + pad * 2 : 0, w = nw + tw, h = fs * 1.6;
    const x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x, y0 = side === 'top' ? y - h : y;
    if (k <= 0) return { x: x0, y: y0, w, h };
    ctx.save(); ctx.beginPath(); ctx.rect(x0 - 2 * u, y0 - 2 * u, (w + 4 * u) * wk.ease.cubicOut(clamp(k)), h + 4 * u); ctx.clip();
    ctx.fillStyle = 'rgba(18,21,25,0.86)'; ctx.fillRect(x0, y0, w, h);
    ctx.strokeStyle = K.rgba(color, 0.9); ctx.lineWidth = 1 * u; ctx.strokeRect(x0 + 0.5 * u, y0 + 0.5 * u, w - u, h - u);
    if (num != null) { ctx.fillStyle = color; ctx.fillRect(x0, y0, nw, h); txt(ctx, String(num), x0 + nw / 2, y0 + h / 2 + 0.5 * u, { size: fs * 0.9, family: MONO, weight: '700', color: P.desk, align: 'center' }); }
    if (text) txt(ctx, text, x0 + nw + pad, y0 + h / 2 + u, { size: fs, weight: '500', color: ink || P.text });
    ctx.restore();
    return { x: x0, y: y0, w, h };
  };
  /** 小点：圆环加中心点（对应点、关键点）。 */
  I.point = (ctx, s, { x, y, k = 1, color = P.cyan, r = 7 } = {}) => {
    if (k <= 0) return;
    const u = s.u, e = wk.ease.cubicOut(clamp(k));
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 1.6 * u;
    ctx.beginPath(); ctx.arc(x, y, r * u * lerp(2.2, 1, e), 0, TAU); ctx.globalAlpha = e; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 2.2 * u, 0, TAU); ctx.fill(); ctx.restore();
  };
  /**
   * 标注线：从 a 拉到 b（k 0→1），可带端点刻度；ext > 0 时在 b 之后再以虚线延长 ext 像素（extK 单独控制）。
   */
  I.ray = (ctx, s, a, b, { k = 1, color = P.cyan, width = 2, dash, ext = 0, extK, ends = true, alpha = 1 } = {}) => {
    if (k <= 0) return;
    const u = s.u, e = wk.ease.cubicInOut(clamp(k)), ex = lerp(a[0], b[0], e), ey = lerp(a[1], b[1], e);
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = width * u; ctx.lineCap = 'round';
    if (dash) ctx.setLineDash(dash.map((d) => d * u));
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    if (ends) { ctx.lineWidth = 1.6 * u; ctx.beginPath(); ctx.moveTo(a[0] + nx * 7 * u, a[1] + ny * 7 * u); ctx.lineTo(a[0] - nx * 7 * u, a[1] - ny * 7 * u); ctx.stroke(); }
    const k2 = extK ?? 1;
    if (ext > 0 && k >= 1 && k2 > 0) {
      const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, el = ext * wk.ease.cubicOut(clamp(k2));
      ctx.setLineDash([9 * u, 7 * u]); ctx.lineWidth = width * 0.8 * u; ctx.globalAlpha = alpha * 0.85;
      ctx.beginPath(); ctx.moveTo(b[0], b[1]); ctx.lineTo(b[0] + ux * el, b[1] + uy * el); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
  };
  /**
   * 角度：以 (x, y) 为顶点，从正北（屏幕上方，按 north 弧度修正画面旋转）画到方向 dir（屏幕弧度），带北向虚线与读数。
   */
  I.angle = (ctx, s, { x, y, r = 60, dir, north = -Math.PI / 2, k = 1, color = P.cyan, label, labelR = 1.5 } = {}) => {
    if (k <= 0) return;
    const u = s.u, e = wk.ease.cubicOut(clamp(k)), R = r * u;
    let d = dir - north; while (d < 0) d += TAU; while (d >= TAU) d -= TAU;
    ctx.save(); ctx.strokeStyle = color; ctx.globalAlpha = 0.7; ctx.lineWidth = 1.2 * u; ctx.setLineDash([5 * u, 5 * u]);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(north) * R * 1.35 * e, y + Math.sin(north) * R * 1.35 * e); ctx.stroke(); ctx.setLineDash([]);
    ctx.globalAlpha = 1; ctx.lineWidth = 1.6 * u; ctx.beginPath(); ctx.arc(x, y, R, north, north + d * e); ctx.stroke();
    ctx.fillStyle = K.rgba(color, 0.12); ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R, north, north + d * e); ctx.closePath(); ctx.fill();
    txt(ctx, 'N', x + Math.cos(north) * R * 1.55, y + Math.sin(north) * R * 1.55, { size: 14 * u, family: MONO, weight: '700', color, align: 'center', alpha: e });
    ctx.restore();
    if (label && k > 0.6) {
      const m = north + d / 2, lx = x + Math.cos(m) * R * labelR, ly = y + Math.sin(m) * R * labelR;
      I.chip(ctx, s, { x: lx, y: ly, text: label, k: (k - 0.6) / 0.4, size: 17, side: 'bottom', align: 'center', color });
    }
  };
  /** 测距线：a 到 b 平行偏移 off 像素的一条带端头的细线，中间一块读数。 */
  I.measure = (ctx, s, a, b, { k = 1, color = P.text, label, off = 24 } = {}) => {
    if (k <= 0) return;
    const u = s.u, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, o = off * u;
    const A = [a[0] + nx * o, a[1] + ny * o], B = [b[0] + nx * o, b[1] + ny * o], e = wk.ease.cubicInOut(clamp(k / 0.7));
    const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1.2 * u; ctx.globalAlpha = 0.9;
    ctx.setLineDash([3 * u, 4 * u]);
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(A[0] + nx * 6 * u, A[1] + ny * 6 * u); ctx.moveTo(b[0], b[1]); ctx.lineTo(B[0] + nx * 6 * u, B[1] + ny * 6 * u); ctx.stroke(); ctx.setLineDash([]);
    ctx.lineWidth = 1.6 * u; ctx.beginPath(); ctx.moveTo(lerp(m[0], A[0], e), lerp(m[1], A[1], e)); ctx.lineTo(lerp(m[0], B[0], e), lerp(m[1], B[1], e)); ctx.stroke();
    // 箭头端
    const ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, hd = 9 * u;
    if (e > 0.98) for (const [P0, sg] of [[A, 1], [B, -1]]) { ctx.beginPath(); ctx.moveTo(P0[0] + (ux * hd + nx * hd * 0.45) * sg, P0[1] + (uy * hd + ny * hd * 0.45) * sg); ctx.lineTo(P0[0], P0[1]); ctx.lineTo(P0[0] + (ux * hd - nx * hd * 0.45) * sg, P0[1] + (uy * hd - ny * hd * 0.45) * sg); ctx.stroke(); }
    ctx.restore();
    if (label && k > 0.7) I.chip(ctx, s, { x: m[0], y: m[1] - 15 * u, text: label, k: (k - 0.7) / 0.3, size: 16, side: 'top', align: 'center', color: P.dim });
  };
  /** 视线锥：从 (x, y) 朝 dir（屏幕弧度）张开 spread（弧度），长 len 像素；渐隐填充加两条边线。 */
  I.cone = (ctx, s, { x, y, dir, spread = 0.5, len = 300, k = 1, color = P.cyan } = {}) => {
    if (k <= 0) return;
    const u = s.u, e = wk.ease.cubicOut(clamp(k)), R = len * u * e, a0 = dir - spread / 2 * e, a1 = dir + spread / 2 * e;
    ctx.save();
    const gr = ctx.createRadialGradient(x, y, 0, x, y, Math.max(1, R)); gr.addColorStop(0, K.rgba(color, 0.32)); gr.addColorStop(1, K.rgba(color, 0));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R, a0, a1); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = K.rgba(color, 0.75); ctx.lineWidth = 1.2 * u; ctx.setLineDash([6 * u, 5 * u]);
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a0) * R, y + Math.sin(a0) * R); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a1) * R, y + Math.sin(a1) * R); ctx.stroke();
    ctx.restore();
  };
  /** 准星：圆环加四段刻度，k 时收拢到位；spin 为转角。 */
  I.reticle = (ctx, s, { x, y, r = 26, k = 1, color = P.cyan, spin = 0 } = {}) => {
    if (k <= 0) return;
    const u = s.u, e = wk.ease.cubicOut(clamp(k)), R = r * u * lerp(1.8, 1, e);
    ctx.save(); ctx.globalAlpha = e; ctx.strokeStyle = color; ctx.lineWidth = 1.6 * u;
    for (let i = 0; i < 4; i++) { const a = spin + (i * Math.PI) / 2; ctx.beginPath(); ctx.arc(x, y, R, a + 0.25, a + Math.PI / 2 - 0.25); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.6); ctx.lineTo(x + Math.cos(a) * R * 1.3, y + Math.sin(a) * R * 1.3); ctx.stroke(); }
    ctx.restore();
  };
  /** 误差椭圆：虚线椭圆 + 淡填充，k 时从中心张开。 */
  I.ellipse = (ctx, s, { x, y, rx, ry, rot = 0, k = 1, color = P.red } = {}) => {
    if (k <= 0) return;
    const u = s.u, e = wk.ease.cubicOut(clamp(k));
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = K.rgba(color, 0.16 * e); ctx.beginPath(); ctx.ellipse(0, 0, Math.max(0.1, rx * e), Math.max(0.1, ry * e), 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 1.6 * u; ctx.setLineDash([6 * u, 4 * u]); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  };
  /** 对应点连线：两张画面里同一个参照点之间的细线，两端小圆环，中点一枚编号。 */
  I.match = (ctx, s, a, b, { k = 1, color = P.cyan, n } = {}) => {
    if (k <= 0) return;
    const u = s.u, e = wk.ease.cubicInOut(clamp(k));
    I.point(ctx, s, { x: a[0], y: a[1], k: clamp(k * 3), color, r: 6 });
    ctx.save(); ctx.strokeStyle = K.rgba(color, 0.85); ctx.lineWidth = 1.3 * u;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(lerp(a[0], b[0], e), lerp(a[1], b[1], e)); ctx.stroke(); ctx.restore();
    if (e >= 0.98) I.point(ctx, s, { x: b[0], y: b[1], k: clamp((k - 0.9) * 10), color, r: 6 });
    if (n != null && k > 0.5) {
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], R = 11 * u;
      ctx.save(); ctx.globalAlpha = clamp((k - 0.5) * 3); ctx.fillStyle = P.desk; ctx.strokeStyle = color; ctx.lineWidth = 1.4 * u;
      ctx.beginPath(); ctx.arc(m[0], m[1], R, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore();
      txt(ctx, String(n), m[0], m[1] + u, { size: 13 * u, family: MONO, weight: '700', color, align: 'center', alpha: clamp((k - 0.5) * 3) });
    }
  };
  /**
   * 放大镜：src（屏幕矩形，原处的小框）放大到 dst（屏幕矩形）。k 0→0.4 两条引线拉出，0.3→1 放大框展开；
   * draw(ctx, dst) 在已裁切的 dst 里画放大后的内容（通常是同一素材、更大的 zoom 的 cam）。
   */
  I.loupe = (ctx, s, { src, dst, k = 1, color = P.cyan, label } = {}, draw) => {
    if (k <= 0) return;
    const u = s.u, e1 = wk.ease.cubicOut(clamp(k / 0.4)), e2 = wk.ease.cubicOut(clamp((k - 0.3) / 0.7));
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1.4 * u; ctx.strokeRect(src.x, src.y, src.w, src.h);
    // 引线：连对应的两个角（取离得远的一对边）
    const pairs = dst.x > src.x + src.w ? [[1, 0], [1, 1]] : dst.x + dst.w < src.x ? [[0, 0], [0, 1]] : dst.y > src.y ? [[0, 1], [1, 1]] : [[0, 0], [1, 0]];
    const corner = (r, cx, cy) => [r.x + cx * r.w, r.y + cy * r.h];
    const dl = { x: lerp(src.x, dst.x, e2), y: lerp(src.y, dst.y, e2), w: lerp(src.w, dst.w, e2), h: lerp(src.h, dst.h, e2) };
    ctx.globalAlpha = 0.6;
    for (const [cx, cy] of pairs) { const a = corner(src, cx, cy), b = corner(dl, 1 - cx, cy); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(lerp(a[0], b[0], e1), lerp(a[1], b[1], e1)); ctx.stroke(); }
    ctx.restore();
    if (e2 <= 0) return;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(dl.x + 6 * u, dl.y + 8 * u, dl.w, dl.h); ctx.restore();
    I.clip(ctx, dl, (c) => { c.fillStyle = P.desk; c.fillRect(dl.x, dl.y, dl.w, dl.h); draw(c, dl); });
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 2 * u; ctx.strokeRect(dl.x, dl.y, dl.w, dl.h);
    // 内侧十字刻度
    ctx.globalAlpha = 0.5; ctx.lineWidth = 1 * u; const mx = dl.x + dl.w / 2, my = dl.y + dl.h / 2, tk = 10 * u;
    ctx.beginPath(); ctx.moveTo(mx, dl.y); ctx.lineTo(mx, dl.y + tk); ctx.moveTo(mx, dl.y + dl.h); ctx.lineTo(mx, dl.y + dl.h - tk); ctx.moveTo(dl.x, my); ctx.lineTo(dl.x + tk, my); ctx.moveTo(dl.x + dl.w, my); ctx.lineTo(dl.x + dl.w - tk, my); ctx.stroke();
    ctx.restore();
    if (label && e2 > 0.7) I.chip(ctx, s, { x: dl.x, y: dl.y, text: label, k: (e2 - 0.7) / 0.3, size: 16, side: 'top', color });
  };
  /** 扫描线：在矩形里从上往下扫过，k 为位置；返回扫描线 y（供镜头只画扫过的部分）。 */
  I.scan = (ctx, s, r, k) => {
    if (k <= 0 || k >= 1) return k <= 0 ? r.y : r.y + r.h;
    const u = s.u, y = r.y + r.h * k;
    ctx.save();
    const gr = ctx.createLinearGradient(0, y - 60 * u, 0, y); gr.addColorStop(0, K.rgba(P.cyan, 0)); gr.addColorStop(1, K.rgba(P.cyan, 0.18));
    ctx.fillStyle = gr; ctx.fillRect(r.x, y - 60 * u, r.w, 60 * u);
    ctx.fillStyle = P.cyan; ctx.globalAlpha = 0.9; ctx.fillRect(r.x, y - 1 * u, r.w, 2 * u);
    ctx.restore();
    return y;
  };

  // ---------- 工作台界面 ----------
  /** 工作台底：深灰台面、各面板底与细边（按画幅缓存）。 */
  I.desk = (ctx, s, L = I.layout(s)) => {
    const cv = K.cached(`vinv-desk:${s.W}x${s.H}:${L.portrait ? 'p' : 'l'}`, s.W, s.H, (g) => {
      const u = s.u;
      g.fillStyle = P.desk; g.fillRect(0, 0, s.W, s.H);
      // 台面细点阵
      g.fillStyle = 'rgba(255,255,255,0.035)';
      for (let y = L.bar.h + 8 * u; y < s.H; y += 16 * u) for (let x = 8 * u; x < s.W; x += 16 * u) g.fillRect(x, y, 1.2 * u, 1.2 * u);
      g.fillStyle = P.panel; g.fillRect(L.bar.x, L.bar.y, L.bar.w, L.bar.h);
      g.fillStyle = P.rule; g.fillRect(0, L.bar.h - 1 * u, s.W, 1 * u);
      for (const r of [L.side, L.tl]) { g.fillStyle = P.panel; g.fillRect(r.x, r.y, r.w, r.h); g.strokeStyle = P.rule; g.lineWidth = 1 * u; g.strokeRect(r.x + 0.5 * u, r.y + 0.5 * u, r.w - u, r.h - u); }
      g.strokeStyle = P.rule; g.lineWidth = 1 * u; g.strokeRect(L.view.x - 0.5 * u, L.view.y - 0.5 * u, L.view.w + u, L.view.h + u);
    });
    ctx.drawImage(cv, 0, 0, s.W, s.H);
  };
  /** 顶栏：左边软件名与路径，右边状态与「示意」角标。 */
  I.topbar = (ctx, s, L, { app = '画面分析台', crumbs = [], status = '', k = 1 } = {}) => {
    const u = s.u, cy = L.bar.h / 2, x0 = 28 * u;
    ctx.save(); ctx.strokeStyle = P.cyan; ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.arc(x0 + 12 * u, cy, 10 * u, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0 - 2 * u, cy); ctx.lineTo(x0 + 26 * u, cy); ctx.moveTo(x0 + 12 * u, cy - 14 * u); ctx.lineTo(x0 + 12 * u, cy + 14 * u); ctx.stroke(); ctx.restore();
    let x = x0 + 40 * u;
    x += txt(ctx, app, x, cy, { size: 21 * u, weight: '700', color: P.text }) + 18 * u;
    crumbs.forEach((c, i) => { x += txt(ctx, '/', x, cy, { size: 19 * u, color: P.faint }) + 12 * u; x += txt(ctx, c, x, cy, { size: 19 * u, color: i === crumbs.length - 1 ? P.text : P.dim, alpha: k }) + 12 * u; });
    I.sample(ctx, s, L);
    if (status) {
      const sw = measure(ctx, status, 17 * u, SANS), sx = s.W - 130 * u - sw;
      ctx.fillStyle = P.cyan; ctx.beginPath(); ctx.arc(sx - 14 * u, cy, 4.5 * u, 0, TAU); ctx.fill();
      txt(ctx, status, sx, cy, { size: 17 * u, color: P.dim });
    }
  };
  /** 「示意」角标：顶栏最右，白色细框。全片不撤。 */
  I.sample = (ctx, s, L = I.layout(s), text = '示意') => {
    const u = s.u, w = 74 * u, h = 34 * u, x = s.W - 28 * u - w, y = L.bar.h / 2 - h / 2;
    ctx.save(); ctx.strokeStyle = P.text; ctx.lineWidth = 1.6 * u; ctx.strokeRect(x, y, w, h);
    txt(ctx, text, x + w / 2, y + h / 2 + u, { size: 19 * u, weight: '700', color: P.text, align: 'center' }); ctx.restore();
  };
  /**
   * 视窗抬头：四角刻度、素材名、时间码、北针（随 cam.rot 转）、比例尺、倍率，以及按素材坐标的十字网格（alpha 随 grid）。
   * @param {{k?:number, label?:string, tc?:string, state?:string, grid?:number, meters?:number|'auto', unit?:number, north?:boolean, scale?:boolean}} o unit 为每素材单位多少米；meters 缺省按当前倍率自动取 5–200 米
   */
  I.hud = (ctx, s, cam, { k = 1, label, tc, state, grid = 0, meters = 'auto', unit = 0.25, north = true, scale = true } = {}) => {
    const u = s.u, r = cam.rect;
    if (grid > 0) I.clip(ctx, r, (c) => {
      c.strokeStyle = K.rgba(P.white, 0.16 * grid); c.lineWidth = 1 * u;
      for (let gx = 100; gx < I.FW; gx += 100) for (let gy = 100; gy < I.FH; gy += 100) { const [x, y] = cam.map([gx, gy]); c.beginPath(); c.moveTo(x - 5 * u, y); c.lineTo(x + 5 * u, y); c.moveTo(x, y - 5 * u); c.lineTo(x, y + 5 * u); c.stroke(); }
    });
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = clamp(k); ctx.strokeStyle = P.text; ctx.lineWidth = 2 * u; const c = 22 * u, m = 12 * u;
    ctx.beginPath();
    for (const [x, y, sx, sy] of [[r.x + m, r.y + m, 1, 1], [r.x + r.w - m, r.y + m, -1, 1], [r.x + r.w - m, r.y + r.h - m, -1, -1], [r.x + m, r.y + r.h - m, 1, -1]]) { ctx.moveTo(x + sx * c, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * c); }
    ctx.stroke(); ctx.restore();
    if (label) I.chip(ctx, s, { x: r.x + 26 * u, y: r.y + 26 * u, text: label, k, size: 17, side: 'bottom', color: P.text, ink: P.text });
    if (tc) {
      const sw = state ? measure(ctx, state, 15 * u, SANS) + 14 * u : 0, w = measure(ctx, tc, 18 * u, MONO, '500') + 20 * u + sw, x = r.x + r.w - 26 * u - w, y = r.y + 26 * u, h = 30 * u;
      ctx.save(); ctx.globalAlpha = clamp(k); ctx.fillStyle = 'rgba(18,21,25,0.8)'; ctx.fillRect(x, y, w, h); ctx.restore();
      if (state) txt(ctx, state, x + 10 * u, y + h / 2 + u, { size: 15 * u, color: P.dim, alpha: clamp(k) });
      txt(ctx, tc, x + 10 * u + sw, y + h / 2 + u, { size: 18 * u, family: MONO, weight: '500', color: P.text, alpha: clamp(k) });
    }
    if (north) {
      const nx = r.x + 52 * u, ny = r.y + r.h - 92 * u, R = 20 * u, a = cam.rot - Math.PI / 2;
      ctx.save(); ctx.globalAlpha = clamp(k); ctx.strokeStyle = P.text; ctx.lineWidth = 1.4 * u; ctx.beginPath(); ctx.arc(nx, ny, R, 0, TAU); ctx.stroke();
      ctx.fillStyle = P.text; ctx.beginPath(); ctx.moveTo(nx + Math.cos(a) * R * 0.95, ny + Math.sin(a) * R * 0.95); ctx.lineTo(nx + Math.cos(a + 2.5) * R * 0.5, ny + Math.sin(a + 2.5) * R * 0.5); ctx.lineTo(nx + Math.cos(a - 2.5) * R * 0.5, ny + Math.sin(a - 2.5) * R * 0.5); ctx.closePath(); ctx.fill();
      ctx.restore();
      txt(ctx, 'N', nx + Math.cos(a) * R * 1.55, ny + Math.sin(a) * R * 1.55, { size: 14 * u, family: MONO, weight: '700', color: P.text, align: 'center', alpha: clamp(k) });
    }
    if (scale) {
      if (meters === 'auto') meters = [5, 10, 20, 50, 100, 200].find((m) => (m / unit) * cam.scale >= 110 * u) || 200;
      const len = (meters / unit) * cam.scale, x = r.x + 30 * u, y = r.y + r.h - 34 * u;
      ctx.save(); ctx.globalAlpha = clamp(k); ctx.fillStyle = 'rgba(18,21,25,0.7)'; ctx.fillRect(x - 8 * u, y - 26 * u, len + 16 * u + 70 * u, 38 * u);
      ctx.fillStyle = P.text; ctx.fillRect(x, y, len / 2, 5 * u); ctx.strokeStyle = P.text; ctx.lineWidth = 1.2 * u; ctx.strokeRect(x, y, len, 5 * u); ctx.restore();
      txt(ctx, `${meters} m`, x + len + 10 * u, y + 2 * u, { size: 15 * u, family: MONO, color: P.text, alpha: clamp(k) });
      txt(ctx, '0', x, y - 12 * u, { size: 13 * u, family: MONO, color: P.dim, alpha: clamp(k) });
      const zx = r.x + r.w - 30 * u;
      txt(ctx, `×${cam.zoom.toFixed(1)}`, zx, y + 2 * u, { size: 17 * u, family: MONO, weight: '500', color: P.text, align: 'right', alpha: clamp(k) });
    }
  };
  /** 侧栏小节标题：小字标题 + 细线，右侧可放计数。 */
  I.section = (ctx, s, { x, y, w, title, right, k = 1 } = {}) => {
    const u = s.u;
    txt(ctx, title, x, y, { size: 16 * u, weight: '700', color: P.dim, alpha: k });
    if (right) txt(ctx, right, x + w, y, { size: 15 * u, family: MONO, color: P.faint, align: 'right', alpha: k });
    ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = P.rule; ctx.fillRect(x, y + 16 * u, w * wk.ease.cubicOut(clamp(k)), 1 * u); ctx.restore();
  };
  /** 列表行：色块 + 编号 + 名称 + 右侧读数；k 从左滑入，active 时底色提亮、左边一条点缀色。 */
  I.row = (ctx, s, { x, y, w, h = 44, color = P.cyan, num, label, value, k = 1, active = 0, valueColor } = {}) => {
    if (k <= 0) return;
    const u = s.u, H = h * u, e = wk.ease.cubicOut(clamp(k)), dx = (1 - e) * 24 * u;
    ctx.save(); ctx.globalAlpha = e;
    if (active > 0) { ctx.fillStyle = K.rgba(P.white, 0.06 * active); ctx.fillRect(x, y, w, H); ctx.fillStyle = color; ctx.globalAlpha = e * active; ctx.fillRect(x, y, 3 * u, H); ctx.globalAlpha = e; }
    ctx.fillStyle = color; ctx.fillRect(x + 14 * u + dx, y + H / 2 - 5 * u, 10 * u, 10 * u);
    ctx.restore();
    let tx = x + 36 * u + dx;
    if (num != null) tx += txt(ctx, String(num).padStart(2, '0'), tx, y + H / 2 + u, { size: 16 * u, family: MONO, weight: '700', color: P.dim, alpha: e }) + 10 * u;
    if (label) txt(ctx, label, tx, y + H / 2 + u, { size: 18 * u, color: P.text, alpha: e });
    if (value) txt(ctx, value, x + w - 12 * u, y + H / 2 + u, { size: 17 * u, family: MONO, weight: '500', color: valueColor || P.text, align: 'right', alpha: e });
    ctx.save(); ctx.globalAlpha = e * 0.6; ctx.fillStyle = P.grid; ctx.fillRect(x, y + H - 1 * u, w, 1 * u); ctx.restore();
  };
  /** 素材卡片：左边缩略图，右边名称与参数。 */
  I.card = (ctx, s, { x, y, w, h = 88, thumb, title, meta, k = 1, active = 0, tag } = {}) => {
    if (k <= 0) return;
    const u = s.u, H = h * u, e = wk.ease.cubicOut(clamp(k)), tw = H * 1.6;
    ctx.save(); ctx.globalAlpha = e;
    ctx.fillStyle = active ? P.panelHi : 'rgba(255,255,255,0.02)'; ctx.fillRect(x, y, w, H);
    ctx.strokeStyle = active ? K.rgba(P.cyan, 0.8 * active + 0.2) : P.rule; ctx.lineWidth = 1 * u; ctx.strokeRect(x + 0.5 * u, y + 0.5 * u, w - u, H - u);
    if (thumb) ctx.drawImage(thumb, x + 8 * u, y + 8 * u, tw - 16 * u, H - 16 * u);
    ctx.restore();
    if (tag) I.chip(ctx, s, { x: x + 8 * u, y: y + 8 * u, num: tag, k: e, size: 14, side: 'bottom', color: active ? P.cyan : P.dim });
    txt(ctx, title, x + tw + 6 * u, y + H * 0.36, { size: 18 * u, weight: '500', color: P.text, alpha: e });
    txt(ctx, meta, x + tw + 6 * u, y + H * 0.68, { size: 14 * u, family: MONO, color: P.dim, alpha: e });
  };
  /** 读数条：标签 + 横条（value 0..1）+ 百分比。 */
  I.meter = (ctx, s, { x, y, w, label, value = 0, k = 1, color = P.cyan, text } = {}) => {
    if (k <= 0) return;
    const u = s.u, e = clamp(k);
    txt(ctx, label, x, y, { size: 16 * u, color: P.dim, alpha: e });
    txt(ctx, text ?? `${Math.round(value * 100)}%`, x + w, y, { size: 16 * u, family: MONO, weight: '700', color, align: 'right', alpha: e });
    ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = P.grid; ctx.fillRect(x, y + 16 * u, w, 6 * u); ctx.fillStyle = color; ctx.fillRect(x, y + 16 * u, w * value, 6 * u); ctx.restore();
  };
  /**
   * 时间轴：上方刻度尺（每秒小刻度、每 5 秒标时间码），下面若干轨道（缩略图条、关键帧菱形），播放头带时间码。
   * @param {{span:number[], head:number, k?:number, tracks:{name:string, tag:string, from:number, to:number, thumb?:(i:number)=>HTMLCanvasElement, keys?:{t:number, label:string, k?:number, color?:string}[], active?:number}[], base?:number[]}} o
   * 返回 { x(t) 时间→屏幕 x, headX }。
   */
  I.timeline = (ctx, s, r, { span, head, k = 1, tracks = [], base } = {}) => {
    const u = s.u, lw = 132 * u, x0 = r.x + lw, x1 = r.x + r.w - 20 * u, X = (t) => lerp(x0, x1, (t - span[0]) / (span[1] - span[0]));
    const ry = r.y + 14 * u, rh = 36 * u;
    // 刻度尺
    ctx.save(); ctx.strokeStyle = P.faint; ctx.lineWidth = 1 * u;
    for (let t = Math.ceil(span[0]); t <= span[1]; t++) { const x = X(t), major = t % 5 === 0; ctx.beginPath(); ctx.moveTo(x, ry + rh); ctx.lineTo(x, ry + rh - (major ? 14 : 6) * u); ctx.stroke(); }
    ctx.restore();
    for (let t = Math.ceil(span[0] / 10) * 10; t <= span[1]; t += 10) txt(ctx, I.tc(t, base).slice(0, 8), X(t) + 5 * u, ry + 10 * u, { size: 13 * u, family: MONO, color: P.dim });
    txt(ctx, '时间轴', r.x + 18 * u, ry + rh / 2, { size: 16 * u, weight: '700', color: P.dim });
    // 轨道
    const th = 52 * u, gap = 10 * u;
    tracks.forEach((tr, i) => {
      const ty = ry + rh + 10 * u + i * (th + gap), a = X(tr.from), b = X(tr.to), act = tr.active ?? 1;
      txt(ctx, tr.tag, r.x + 18 * u, ty + th / 2, { size: 17 * u, family: MONO, weight: '700', color: act > 0.5 ? P.cyan : P.dim });
      txt(ctx, tr.name, r.x + 44 * u, ty + th / 2, { size: 16 * u, color: P.dim });
      ctx.save(); ctx.fillStyle = P.panelHi; ctx.fillRect(x0, ty, x1 - x0, th); ctx.restore();
      I.clip(ctx, { x: a, y: ty, w: (b - a) * wk.ease.cubicOut(clamp(k)), h: th }, (c) => {
        const tw = th * 1.6;
        for (let j = 0, x = a; x < b; j++, x += tw) { const cv = tr.thumb && tr.thumb(j); if (cv) c.drawImage(cv, x, ty, tw, th); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x + tw - 1 * u, ty, 1 * u, th); }
        c.fillStyle = `rgba(21,24,28,${0.55 - 0.4 * act})`; c.fillRect(a, ty, b - a, th);
      });
      ctx.save(); ctx.strokeStyle = act > 0.5 ? K.rgba(P.cyan, 0.7) : P.rule; ctx.lineWidth = 1.2 * u; ctx.strokeRect(a, ty, (b - a) * clamp(k), th); ctx.restore();
      for (const key of tr.keys || []) {
        const kk = key.k ?? 1; if (kk <= 0) continue;
        const x = X(key.t), e = wk.ease.cubicOut(clamp(kk)), d = 8 * u * lerp(1.8, 1, e), col = key.color || P.cyan;
        ctx.save(); ctx.globalAlpha = e; ctx.fillStyle = col; ctx.strokeStyle = P.desk; ctx.lineWidth = 2 * u;
        ctx.beginPath(); ctx.moveTo(x, ty - d); ctx.lineTo(x + d, ty); ctx.lineTo(x, ty + d); ctx.lineTo(x - d, ty); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.globalAlpha = e * 0.6; ctx.fillRect(x - 0.75 * u, ty, 1.5 * u, th); ctx.restore();
        txt(ctx, key.label, x + 12 * u, ty + 13 * u, { size: 14 * u, family: MONO, weight: '700', color: col, alpha: e });
      }
    });
    // 播放头
    const hx = X(head), bottom = ry + rh + 10 * u + tracks.length * (th + gap) - gap;
    ctx.save(); ctx.fillStyle = P.cyan; ctx.fillRect(hx - 1 * u, ry, 2 * u, bottom - ry);
    const label = I.tc(head, base), lw2 = measure(ctx, label, 14 * u, MONO, '700') + 16 * u;
    ctx.beginPath(); ctx.roundRect(hx - lw2 / 2, ry - 4 * u, lw2, 24 * u, 3 * u); ctx.fill();
    ctx.beginPath(); ctx.moveTo(hx - 6 * u, ry + 20 * u); ctx.lineTo(hx + 6 * u, ry + 20 * u); ctx.lineTo(hx, ry + 28 * u); ctx.closePath(); ctx.fill(); ctx.restore();
    txt(ctx, label, hx, ry + 8.5 * u, { size: 14 * u, family: MONO, weight: '700', color: P.desk, align: 'center' });
    return { x: X, headX: hx, headY: ry + 8 * u };
  };
  /** 鼠标指针：箭头；press 0..1 按下时缩一点、周围一圈。 */
  I.cursor = (ctx, s, { x, y, k = 1, press = 0 } = {}) => {
    if (k <= 0) return;
    const u = s.u, sc = (1 - press * 0.12) * u;
    ctx.save(); ctx.globalAlpha = clamp(k);
    if (press > 0) { ctx.strokeStyle = K.rgba(P.white, 0.5 * press); ctx.lineWidth = 1.5 * u; ctx.beginPath(); ctx.arc(x, y, 16 * u, 0, TAU); ctx.stroke(); }
    ctx.translate(x, y); ctx.scale(sc, sc);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 26); ctx.lineTo(6.5, 20); ctx.lineTo(11, 30); ctx.lineTo(15, 28); ctx.lineTo(10.5, 18.5); ctx.lineTo(19, 18.5); ctx.closePath();
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.save(); ctx.translate(2, 2); ctx.fill(); ctx.restore();
    ctx.fillStyle = P.white; ctx.fill(); ctx.strokeStyle = P.desk; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  };
  /** 收尾：很轻的暗角（缓存）。 */
  I.finish = (ctx, s) => {
    const cv = K.cached(`vinv-vig:${s.W}x${s.H}`, s.W, s.H, (g, W, H) => {
      const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.62); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.28)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
    });
    ctx.drawImage(cv, 0, 0, s.W, s.H);
  };
})();
