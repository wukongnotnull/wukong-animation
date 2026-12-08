/* 案情板 · 风格积木 —— 挂在 wk.board 下。依赖 wk.c2d。
 * 墙上的线索关系板：木框软木板、顶灯光斑与暗角；钉上去的拍立得照片卡、彩色便签、撕下的纸条、小地图片段、图钉与胶带；
 * 红线从图钉拉到图钉（带下垂弧度与投影）；手写标签、问号与红笔圈。
 * 坐标：「板面坐标」即 zoom = 1 时的屏幕像素（整块板刚好装进画面）；镜头推拉由 view 负责。长度参数都已乘 s.u。
 * 卡片的位置一律写图钉所在的点（卡片挂在图钉下面、绕图钉摆动），红线因此可以直接连图钉。
 */
(function () {
  'use strict';
  const K = wk.c2d;
  const B = (wk.board = {});
  const TAU = Math.PI * 2, HAND = 'Long Cang', SANS = 'Noto Sans SC';

  /** 色板（STYLE.md「2. 色彩」） */
  B.palette = {
    cork: '#B4824E', corkDark: '#7A4E28', corkLight: '#D3A46C', wood: '#6A4024', woodLight: '#93623A', wall: '#2B2420',
    paper: '#F4F0E6', ink: '#1F2433', red: '#C9222C', redHi: '#EE5A5E', marker: '#D6232E',
    yellow: '#F7D85A', pink: '#F4A6B8', blue: '#9FD0EE', green: '#B5DD8C', tape: '#E8DDB5',
  };
  const P = B.palette;
  B.PIN_COLORS = { red: '#D8323A', yellow: '#F2C230', blue: '#2F7FD6', green: '#3BA55C', white: '#EDEDED' };

  /** 板框：缺省四周留 3% 画宽、4% 画高。返回 { x, y, w, h, frame }（frame 为木框宽）。 */
  B.frame = (s) => {
    const fw = 40 * s.u, mx = (s.orientation === 'portrait' ? 0.04 : 0.025) * s.W, my = (s.orientation === 'portrait' ? 0.03 : 0.04) * s.H;
    return { x: mx, y: my, w: s.W - 2 * mx, h: s.H - 2 * my, frame: fw };
  };

  // ---------- 镜头 ----------
  let ZOOM = 1;
  /** 推拉：v = { cx, cy, zoom }，以板面上的 (cx, cy) 为画面中心。与 B.end 成对使用。 */
  B.view = function (ctx, s, v) {
    ZOOM = v.zoom;
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
  };
  B.end = function (ctx) { ctx.restore(); ZOOM = 1; };
  /** 两组机位之间插值（zoom 按比例）。 */
  B.blend = (a, b, k) => ({ cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) });
  /** 机位序列：moves = [[到达时刻, 起步时刻, 机位], …]，按 sineInOut 依次移动；t 在第一段之前取第一个机位。 */
  B.path = function (moves, t) {
    let v = moves[0][2];
    for (let i = 1; i < moves.length; i++) { const [end, start, to] = moves[i]; v = B.blend(v, to, wk.ease.sineInOut(wk.seg(t, start, end))); }
    return v;
  };

  // ---------- 板面 ----------
  const RES = 2; // 缓存纹理按 2 倍分辨率画，推近到 2 倍仍清楚
  function corkTexture(w, h, u, seed) {
    return K.cached(`board-cork:${Math.round(w)}x${Math.round(h)}:${seed}`, Math.ceil(w * RES), Math.ceil(h * RES), (g, W, H) => {
      const r = wk.rng(seed), n = wk.noise(seed), uu = u * RES;
      g.fillStyle = P.cork; g.fillRect(0, 0, W, H);
      // 低频斑驳
      const img = g.getImageData(0, 0, W, H), d = img.data, sc = 1 / (160 * uu);
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
        const m = n.fbm2(x * sc, y * sc, 3) * 26;
        for (let dy = 0; dy < 2 && y + dy < H; dy++) for (let dx = 0; dx < 2 && x + dx < W; dx++) { const i = ((y + dy) * W + x + dx) * 4; d[i] += m; d[i + 1] += m * 0.8; d[i + 2] += m * 0.55; }
      }
      g.putImageData(img, 0, 0);
      // 颗粒：深浅不一的小碎粒
      const cols = ['#8E5D32', '#9C6A3C', '#C6955D', '#D6AA74', '#A87443', '#734522', '#E0BB88'];
      const N = Math.round((W * H) / (26 * uu * uu));
      for (let i = 0; i < N; i++) {
        const x = r() * W, y = r() * H, rr = (0.6 + r() * r() * 2.6) * uu;
        g.fillStyle = cols[(r() * cols.length) | 0]; g.globalAlpha = 0.35 + r() * 0.5;
        g.beginPath(); g.ellipse(x, y, rr, rr * (0.5 + r() * 0.5), r() * TAU, 0, TAU); g.fill();
      }
      // 深色孔隙
      g.fillStyle = '#4A2C16';
      for (let i = 0; i < N / 10; i++) { g.globalAlpha = 0.3 + r() * 0.5; const x = r() * W, y = r() * H, rr = (0.4 + r() * 1.1) * uu; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.fill(); }
      // 旧针眼：小黑点，外面一圈浅色
      for (let i = 0; i < 46; i++) {
        const x = r() * W, y = r() * H;
        g.globalAlpha = 0.5; g.fillStyle = '#E2BE8C'; g.beginPath(); g.arc(x, y, 2.6 * uu, 0, TAU); g.fill();
        g.globalAlpha = 0.85; g.fillStyle = '#2A170A'; g.beginPath(); g.arc(x, y, 1.1 * uu, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    });
  }
  function woodStrip(g, pts, horiz, r, len, thick, uu) {
    g.save();
    g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.clip();
    const x0 = Math.min(...pts.map((q) => q[0])), y0 = Math.min(...pts.map((q) => q[1]));
    g.fillStyle = P.wood; g.fillRect(x0, y0, horiz ? len : thick, horiz ? thick : len);
    for (let i = 0; i < 26; i++) {
      const off = r() * thick, amp = (0.5 + r() * 2.5) * uu, fr = 0.002 + r() * 0.01, ph = r() * TAU;
      g.strokeStyle = r() < 0.5 ? 'rgba(40,20,8,0.35)' : 'rgba(170,120,70,0.25)'; g.lineWidth = (0.6 + r() * 1.6) * uu;
      g.beginPath();
      for (let a = 0; a <= len; a += 8 * uu) { const b = off + amp * Math.sin(a * fr + ph) + amp * 0.4 * Math.sin(a * fr * 3.1 + ph); if (horiz) (a ? g.lineTo(x0 + a, y0 + b) : g.moveTo(x0 + a, y0 + b)); else (a ? g.lineTo(x0 + b, y0 + a) : g.moveTo(x0 + b, y0 + a)); }
      g.stroke();
    }
    g.restore();
  }
  function frameTexture(w, h, fw, u, seed) {
    return K.cached(`board-frame:${Math.round(w)}x${Math.round(h)}:${seed}`, Math.ceil(w * RES), Math.ceil(h * RES), (g, W, H) => {
      const r = wk.rng(seed + 1), F = fw * RES, uu = u * RES;
      woodStrip(g, [[0, 0], [W, 0], [W - F, F], [F, F]], true, r, W, F, uu);
      woodStrip(g, [[0, H], [W, H], [W - F, H - F], [F, H - F]], true, r, W, F, uu);
      woodStrip(g, [[0, 0], [F, F], [F, H - F], [0, H]], false, r, H, F, uu);
      woodStrip(g, [[W, 0], [W - F, F], [W - F, H - F], [W, H]], false, r, H, F, uu);
      // 斜面：上、左亮，下、右暗；内沿一道深缝
      const bev = (pts, c) => { g.fillStyle = c; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.fill(); };
      const b = F * 0.22;
      bev([[0, 0], [W, 0], [W - b, b], [b, b]], 'rgba(255,220,170,0.22)');
      bev([[0, 0], [b, b], [b, H - b], [0, H]], 'rgba(255,220,170,0.14)');
      bev([[0, H], [W, H], [W - b, H - b], [b, H - b]], 'rgba(20,8,0,0.35)');
      bev([[W, 0], [W - b, b], [W - b, H - b], [W, H]], 'rgba(20,8,0,0.3)');
      g.strokeStyle = 'rgba(25,10,2,0.55)'; g.lineWidth = 2 * uu;
      g.beginPath(); g.moveTo(0, 0); g.lineTo(F, F); g.moveTo(W, 0); g.lineTo(W - F, F); g.moveTo(0, H); g.lineTo(F, H - F); g.moveTo(W, H); g.lineTo(W - F, H - F); g.stroke();
      g.strokeStyle = 'rgba(25,10,2,0.8)'; g.lineWidth = 3 * uu; g.strokeRect(F, F, W - 2 * F, H - 2 * F);
      // 软木上紧贴木框的一圈内阴影
      for (const [x, y, ww, hh, gx0, gy0, gx1, gy1] of [[F, F, W - 2 * F, 22 * uu, 0, F, 0, F + 22 * uu], [F, F, 16 * uu, H - 2 * F, F, 0, F + 16 * uu, 0]]) {
        const gr = g.createLinearGradient(gx0, gy0, gx1, gy1); gr.addColorStop(0, 'rgba(30,12,0,0.45)'); gr.addColorStop(1, 'rgba(30,12,0,0)');
        g.fillStyle = gr; g.fillRect(x, y, ww, hh);
      }
    });
  }
  /**
   * 板（每帧第一句，在 view 里画）：墙、板的投影、软木（缓存）、木框（缓存）。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {{seed?:number}} [o]
   */
  B.board = function (ctx, s, o = {}) {
    const f = B.frame(s), seed = o.seed ?? 11;
    ctx.save();
    const pad = Math.max(s.W, s.H);
    const wall = ctx.createLinearGradient(0, -pad, 0, s.H + pad);
    wall.addColorStop(0, '#3A312A'); wall.addColorStop(0.5, P.wall); wall.addColorStop(1, '#1C1714');
    ctx.fillStyle = wall; ctx.fillRect(-pad, -pad, s.W + 2 * pad, s.H + 2 * pad);
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 30 * s.u * ZOOM; ctx.shadowOffsetY = 14 * s.u * ZOOM;
    ctx.fillStyle = P.wood; ctx.fillRect(f.x, f.y, f.w, f.h);
    ctx.restore();
    const F = f.frame;
    ctx.drawImage(corkTexture(f.w - 2 * F, f.h - 2 * F, s.u, seed), f.x + F, f.y + F, f.w - 2 * F, f.h - 2 * F);
    ctx.drawImage(frameTexture(f.w, f.h, F, s.u, seed), f.x, f.y, f.w, f.h);
  };
  /**
   * 顶灯（在 view 里、所有卡片之后画）：板上方一盏灯，越往下越暗，正中一块暖色光斑。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {{x?:number, y?:number, k?:number}} [o] (x, y) 为光斑中心（板面坐标），缺省板面上部正中
   */
  B.lamp = function (ctx, s, o = {}) {
    const f = B.frame(s), x = o.x ?? s.W * 0.5, y = o.y ?? f.y + f.h * 0.28, k = o.k ?? 1, R = Math.hypot(f.w, f.h) * 0.62;
    ctx.save();
    const dark = ctx.createRadialGradient(x, y, R * 0.18, x, y, R);
    dark.addColorStop(0, 'rgba(20,8,0,0)'); dark.addColorStop(0.6, `rgba(20,8,0,${0.18 * k})`); dark.addColorStop(1, `rgba(12,5,0,${0.5 * k})`);
    ctx.fillStyle = dark; ctx.fillRect(f.x - R, f.y - R, f.w + 2 * R, f.h + 2 * R);
    ctx.globalCompositeOperation = 'screen';
    const hot = ctx.createRadialGradient(x, y, 0, x, y, R * 0.5);
    hot.addColorStop(0, `rgba(255,214,150,${0.2 * k})`); hot.addColorStop(1, 'rgba(255,214,150,0)');
    ctx.fillStyle = hot; ctx.fillRect(x - R, y - R, 2 * R, 2 * R);
    ctx.restore();
  };

  // ---------- 卡片的「钉上去」 ----------
  /**
   * 挂一张卡：k 0→0.4 卡片从近处落到板上（变小、影子收拢），0.4→1 绕图钉轻轻摆两下后静止；图钉在落定时按下去。
   * draw(ctx) 在卡片本地坐标里画卡片本身：原点是图钉，卡片的上沿在 y = -top，水平居中。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{x:number, y:number, w:number, h:number, rot?:number, k?:number, top?:number, pin?:string|false, swing?:number, lift?:number}} o
   *   rot 静止时的角度（弧度）；top 图钉到卡片上沿的距离（缺省 0.07h）；pin 图钉颜色名（B.PIN_COLORS）或 false；swing 摆幅（弧度，缺省 0.09）
   * @param {(ctx:CanvasRenderingContext2D, shadow:{blur:number, x:number, y:number}) => void} draw
   */
  B.hang = function (ctx, s, o, draw) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const drop = wk.ease.cubicOut(wk.seg(k, 0, 0.4)), sw = wk.seg(k, 0.4, 1), lift = 1 - drop;
    const ang = (o.rot ?? 0) + (o.swing ?? 0.09) * Math.sin(sw * Math.PI * 4.2) * Math.exp(-3.6 * sw) * (sw > 0 ? 1 : 0) + lift * 0.12;
    ctx.save();
    ctx.globalAlpha *= wk.seg(k, 0, 0.06);
    ctx.translate(o.x + lift * 30 * s.u, o.y - lift * 70 * s.u);
    ctx.scale(1 + 0.16 * lift, 1 + 0.16 * lift);
    ctx.rotate(ang);
    const sh = { blur: (10 + 34 * lift) * s.u * ZOOM, x: (4 + 26 * lift) * s.u * ZOOM, y: (8 + 44 * lift) * s.u * ZOOM };
    draw(ctx, sh);
    ctx.restore();
    if (o.pin !== false) B.pin(ctx, s, { x: o.x, y: o.y, color: o.pin || 'red', k: wk.seg(k, 0.3, 0.45) });
  };
  /** 带投影地填当前路径。 */
  function shadowFill(ctx, sh, fill, alpha = 0.55) {
    ctx.save();
    ctx.shadowColor = `rgba(26,14,5,${alpha})`; ctx.shadowBlur = sh.blur; ctx.shadowOffsetX = sh.x; ctx.shadowOffsetY = sh.y;
    ctx.fillStyle = fill; ctx.fill();
    ctx.restore();
  }

  /**
   * 图钉：板上的投影与针、圆头（顶左亮、底右暗）和一点高光。k 0..1 时从大到小按下去。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {{x:number, y:number, color?:string, k?:number, r?:number}} o
   */
  B.pin = function (ctx, s, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const e = wk.ease.cubicOut(k), r = (o.r ?? 11) * s.u * (1 + 0.6 * (1 - e)), c = B.PIN_COLORS[o.color] || o.color || B.PIN_COLORS.red, x = o.x, y = o.y - (1 - e) * 10 * s.u;
    ctx.save();
    ctx.globalAlpha *= wk.seg(k, 0, 0.3);
    ctx.fillStyle = 'rgba(20,8,0,0.38)';
    ctx.beginPath(); ctx.ellipse(x + r * 0.75, y + r * 0.95, r * 0.95, r * 0.7, 0.5, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(200,200,205,0.9)'; ctx.lineWidth = 1.6 * s.u;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + r * 0.5, y + r * 0.7); ctx.stroke();
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, K.rgba('#FFFFFF', 0.55)); g.addColorStop(0.25, c); g.addColorStop(1, shade(c, 0.55));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = K.rgba(shade(c, 0.4), 0.7); ctx.lineWidth = 1.2 * s.u; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.ellipse(x - r * 0.38, y - r * 0.42, r * 0.22, r * 0.14, -0.6, 0, TAU); ctx.fill();
    ctx.restore();
  };
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16), r = ((n >> 16) & 255) * f, g = ((n >> 8) & 255) * f, b = (n & 255) * f;
    return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
  }

  // ---------- 文字 ----------
  /**
   * 手写字：Long Cang 字体，k 0..1 从左到右「写」出来。lines 可为多行。
   * @param {CanvasRenderingContext2D} ctx @param {string|string[]} lines
   * @param {{x:number, y:number, size:number, color?:string, k?:number, rot?:number, align?:'left'|'center', lh?:number, alpha?:number, maxW?:number}} o (x, y) 为第一行的基线起点（align center 时为中点）；maxW 给定时最宽的一行超出就整体缩小字号
   */
  B.scrawl = function (ctx, lines, o) {
    const k = wk.clamp(o.k ?? 1), al = o.alpha ?? 1;
    if (k <= 0 || al <= 0) return;
    const L = Array.isArray(lines) ? lines : [lines], lh = (o.lh ?? 1.15) * o.size;
    ctx.save();
    ctx.globalAlpha *= al;
    ctx.translate(o.x, o.y); ctx.rotate(o.rot ?? 0);
    let size = o.size;
    ctx.font = wk.font(HAND, Math.round(size));
    let ws = L.map((l) => ctx.measureText(l).width);
    if (o.maxW && Math.max(...ws) > o.maxW) { size *= o.maxW / Math.max(...ws); ctx.font = wk.font(HAND, Math.round(size)); ws = L.map((l) => ctx.measureText(l).width); }
    const total = ws.reduce((a, b) => a + b, 0);
    let left = k * total;
    ctx.fillStyle = o.color || P.ink; ctx.textBaseline = 'alphabetic';
    L.forEach((l, i) => {
      if (left <= 0) return;
      const w = ws[i], x0 = o.align === 'center' ? -w / 2 : 0, show = Math.min(w, left);
      left -= w;
      ctx.save();
      ctx.beginPath(); ctx.rect(x0 - size * 0.2, i * lh - size * 1.2, show + size * 0.25, size * 1.6); ctx.clip();
      ctx.fillText(l, x0, i * lh);
      ctx.restore();
    });
    ctx.restore();
  };

  // ---------- 卡片 ----------
  /**
   * 拍立得照片卡：白边（下沿宽，写手写标题）、picture 里画照片内容、表面一层淡光泽。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{x:number, y:number, w:number, h?:number, rot?:number, k?:number, pin?:string|false, caption?:string, captionK?:number, seed?:number}} o h 缺省 1.2w；captionK 为标题写出的进度（缺省随 k）
   * @param {(ctx:CanvasRenderingContext2D, w:number, h:number) => void} picture 在 (0,0)-(w,h) 的照片区里画，已裁切
   */
  B.photo = function (ctx, s, o, picture) {
    const w = o.w, h = o.h ?? w * 1.2, m = w * 0.065, pw = w - 2 * m, ph = Math.min(pw, h - m - h * 0.2), top = 0.07 * h;
    B.hang(ctx, s, { ...o, h, top }, (g, sh) => {
      const x0 = -w / 2, y0 = -top;
      g.beginPath(); g.rect(x0, y0, w, h);
      shadowFill(g, sh, P.paper);
      const pg = g.createLinearGradient(x0, y0, x0 + w, y0 + h); pg.addColorStop(0, 'rgba(255,255,255,0.5)'); pg.addColorStop(1, 'rgba(200,190,170,0.3)');
      g.fillStyle = pg; g.fillRect(x0, y0, w, h);
      g.save();
      g.translate(x0 + m, y0 + m);
      g.beginPath(); g.rect(0, 0, pw, ph); g.clip();
      picture(g, pw, ph);
      // 照片的褪色、暗角与斜向光泽
      const v = g.createRadialGradient(pw / 2, ph / 2, pw * 0.3, pw / 2, ph / 2, pw * 0.8); v.addColorStop(0, 'rgba(40,20,0,0)'); v.addColorStop(1, 'rgba(40,20,0,0.35)');
      g.fillStyle = v; g.fillRect(0, 0, pw, ph);
      g.fillStyle = 'rgba(255,240,215,0.08)'; g.fillRect(0, 0, pw, ph);
      const gl = g.createLinearGradient(0, 0, pw, ph); gl.addColorStop(0.3, 'rgba(255,255,255,0)'); gl.addColorStop(0.42, 'rgba(255,255,255,0.16)'); gl.addColorStop(0.55, 'rgba(255,255,255,0)');
      g.fillStyle = gl; g.fillRect(0, 0, pw, ph);
      g.restore();
      g.strokeStyle = 'rgba(60,40,20,0.25)'; g.lineWidth = 1 * s.u; g.strokeRect(x0 + m, y0 + m, pw, ph);
      if (o.caption) B.scrawl(g, o.caption, { x: 0, y: y0 + m + ph + (h - m - ph) * 0.66, size: Math.min((h - m - ph) * 0.6, w * 0.13), maxW: w * 0.88, align: 'center', k: o.captionK ?? wk.seg(o.k ?? 1, 0.5, 1), rot: -0.02 });
    });
  };
  /**
   * 便签：方形彩色纸，顶边一条略深的背胶，右下角微微翘起；上面手写几行字。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{x:number, y:number, w:number, color?:string, rot?:number, k?:number, pin?:string|false, lines?:string[], size?:number, textK?:number, ink?:string}} o color 用 palette 里的 yellow / pink / blue / green 或色值
   */
  B.note = function (ctx, s, o) {
    const w = o.w, h = w, top = 0.1 * h, col = P[o.color] || o.color || P.yellow;
    B.hang(ctx, s, { ...o, h, top, swing: o.swing ?? 0.12 }, (g, sh) => {
      const x0 = -w / 2, y0 = -top, c = w * 0.1;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + w, y0); g.lineTo(x0 + w, y0 + h - c); g.quadraticCurveTo(x0 + w - c * 0.2, y0 + h - c * 0.15, x0 + w - c, y0 + h + c * 0.05); g.lineTo(x0, y0 + h); g.closePath();
      shadowFill(g, sh, col, 0.45);
      g.save(); g.clip();
      const gr = g.createLinearGradient(0, y0, 0, y0 + h); gr.addColorStop(0, 'rgba(0,0,0,0.08)'); gr.addColorStop(0.16, 'rgba(0,0,0,0)'); gr.addColorStop(0.85, 'rgba(255,255,255,0.1)'); gr.addColorStop(1, 'rgba(0,0,0,0.06)');
      g.fillStyle = gr; g.fillRect(x0, y0, w, h + c);
      const curl = g.createLinearGradient(x0 + w - c * 1.6, y0 + h - c * 1.6, x0 + w, y0 + h); curl.addColorStop(0, 'rgba(255,255,255,0)'); curl.addColorStop(1, 'rgba(255,255,255,0.35)');
      g.fillStyle = curl; g.fillRect(x0 + w - c * 2, y0 + h - c * 2, c * 2, c * 2.2);
      g.restore();
      if (o.lines) { const size = o.size ?? w * 0.17; B.scrawl(g, o.lines, { x: x0 + w * 0.1, y: y0 + h * 0.2 + size * 1.05, size, maxW: w * 0.82, k: o.textK ?? wk.seg(o.k ?? 1, 0.45, 1), color: o.ink || P.ink, lh: 1.2 }); }
    });
  };
  const EDGES = new Map();
  /** 撕边：沿矩形四边生成锯齿点（seed 决定，torn 指定哪几条边是撕开的：'t' 'r' 'b' 'l'）。 */
  function tornRect(w, h, seed, torn, u) {
    const key = `${w | 0}x${h | 0}:${seed}:${torn}`;
    let pts = EDGES.get(key);
    if (pts) return pts;
    const r = wk.rng(seed), out = [], step = 7 * u, amp = 4.5 * u;
    const edge = (ax, ay, bx, by, rough) => {
      const L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / step)), nx = -(by - ay) / L, ny = (bx - ax) / L;
      for (let i = 0; i < n; i++) { const f = i / n, j = rough ? (r() - 0.5) * 2 * amp + Math.sin(f * 9 + seed) * amp * 0.6 : 0; out.push([wk.lerp(ax, bx, f) + nx * j, wk.lerp(ay, by, f) + ny * j]); }
    };
    edge(0, 0, w, 0, torn.includes('t')); edge(w, 0, w, h, torn.includes('r')); edge(w, h, 0, h, torn.includes('b')); edge(0, h, 0, 0, torn.includes('l'));
    if (EDGES.size > 200) EDGES.clear();
    EDGES.set(key, out);
    return out;
  }
  /**
   * 撕下的纸条：横格本子纸（蓝横线、红竖线），撕开的边是锯齿；上面一行或几行手写。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{x:number, y:number, w:number, h:number, rot?:number, k?:number, pin?:string|false, tape?:boolean, lines?:string[], size?:number, textK?:number, ink?:string, seed?:number, torn?:string, ruled?:boolean}} o tape 为 true 时用两片胶带贴住、不用图钉
   */
  B.scrap = function (ctx, s, o) {
    const w = o.w, h = o.h, top = o.tape ? h / 2 : 0.18 * h, seed = o.seed ?? 3;
    B.hang(ctx, s, { ...o, top, pin: o.tape ? false : o.pin, swing: o.tape ? 0.02 : o.swing ?? 0.07 }, (g, sh) => {
      const x0 = -w / 2, y0 = -top, pts = tornRect(w, h, seed, o.torn ?? 'rl', s.u);
      g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(x0 + q[0], y0 + q[1]) : g.moveTo(x0 + q[0], y0 + q[1]))); g.closePath();
      shadowFill(g, sh, '#F6F2E4', 0.45);
      g.save(); g.clip();
      if (o.ruled !== false) {
        const lh = o.size ? o.size * 1.25 : h / 3;
        g.strokeStyle = 'rgba(80,130,200,0.35)'; g.lineWidth = 1.2 * s.u;
        for (let y = y0 + lh * 0.95; y < y0 + h; y += lh) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + w, y); g.stroke(); }
        g.strokeStyle = 'rgba(210,60,60,0.4)'; g.beginPath(); g.moveTo(x0 + w * 0.08, y0); g.lineTo(x0 + w * 0.08, y0 + h); g.stroke();
      }
      g.restore();
      if (o.lines) { const size = o.size ?? h * 0.5; B.scrawl(g, o.lines, { x: x0 + w * 0.13, y: y0 + size * 1.05, size, maxW: w * 0.8, k: o.textK ?? wk.seg(o.k ?? 1, 0.45, 1), color: o.ink || P.ink, lh: 1.25 }); }
      if (o.tape) { B.tape(g, s, { x: x0 + w * 0.02, y: y0 + h * 0.15, w: 70 * s.u, rot: -0.7 }); B.tape(g, s, { x: x0 + w * 0.98, y: y0 + h * 0.85, w: 70 * s.u, rot: -0.7 }); }
    });
  };
  /**
   * 一片胶带：半透明米黄、两端锯齿，表面一点纤维纹。在当前坐标系里以 (x, y) 为中心。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {{x:number, y:number, w:number, h?:number, rot?:number, seed?:number}} o
   */
  B.tape = function (ctx, s, o) {
    const w = o.w, h = o.h ?? w * 0.36, r = wk.rng(o.seed ?? Math.round(o.x * 7 + o.y * 3));
    ctx.save();
    ctx.translate(o.x, o.y); ctx.rotate(o.rot ?? 0);
    ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, -h / 2);
    for (let i = 1; i <= 6; i++) ctx.lineTo(w / 2 + (i % 2 ? -1 : 1) * 2.5 * s.u, -h / 2 + (h * i) / 6);
    ctx.lineTo(-w / 2, h / 2);
    for (let i = 1; i <= 6; i++) ctx.lineTo(-w / 2 + (i % 2 ? 1 : -1) * 2.5 * s.u, h / 2 - (h * i) / 6);
    ctx.closePath();
    ctx.fillStyle = K.rgba(P.tape, 0.78); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1 * s.u;
    for (let i = 0; i < 5; i++) { const y = -h / 2 + r() * h; ctx.beginPath(); ctx.moveTo(-w / 2, y); ctx.lineTo(w / 2, y + (r() - 0.5) * 3 * s.u); ctx.stroke(); }
    ctx.restore();
  };
  /**
   * 小地图片段：撕下的一角平面图，胶带贴住；draw 在 (0,0)-(w,h) 里画内容（已裁切），底色是带细格的米色纸。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{x:number, y:number, w:number, h:number, rot?:number, k?:number, seed?:number}} o (x, y) 为纸片中心
   * @param {(ctx:CanvasRenderingContext2D, w:number, h:number) => void} draw
   */
  B.map = function (ctx, s, o, draw) {
    const w = o.w, h = o.h, seed = o.seed ?? 8;
    B.hang(ctx, s, { ...o, top: h / 2, pin: false, swing: 0.015 }, (g, sh) => {
      const x0 = -w / 2, y0 = -h / 2, pts = tornRect(w, h, seed, 'rb', s.u);
      g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(x0 + q[0], y0 + q[1]) : g.moveTo(x0 + q[0], y0 + q[1]))); g.closePath();
      shadowFill(g, sh, '#EFE8D4', 0.45);
      g.save(); g.clip();
      g.strokeStyle = 'rgba(90,120,150,0.18)'; g.lineWidth = 1 * s.u;
      const st = 18 * s.u;
      g.beginPath();
      for (let x = x0; x < x0 + w; x += st) { g.moveTo(x, y0); g.lineTo(x, y0 + h); }
      for (let y = y0; y < y0 + h; y += st) { g.moveTo(x0, y); g.lineTo(x0 + w, y); }
      g.stroke();
      g.translate(x0, y0);
      draw(g, w, h);
      g.restore();
      B.tape(g, s, { x: x0 + 6 * s.u, y: y0 + 6 * s.u, w: 80 * s.u, rot: -0.75 });
      B.tape(g, s, { x: x0 + w - 10 * s.u, y: y0 + 4 * s.u, w: 70 * s.u, rot: 0.7 });
    });
  };

  // ---------- 红线与红笔 ----------
  /** 两颗图钉之间的下垂弧线：二次曲线，控制点在中点下方；返回 n+1 个点。 */
  function sagCurve(a, b, sag, n = 32) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + sag * L, out = [];
    for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * mx + t * t * b[0], u * u * a[1] + 2 * u * t * my + t * t * b[1]]); }
    return out;
  }
  /**
   * 红线：从图钉 a 拉到图钉 b。k 0..1 拉出的过程里线是绷直的、末端跟着「手」走；拉到后松开，弧度垂下来、晃一下停住。
   * 线下有一道投影，表面有一段段捻线的亮纹。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {number[]} a @param {number[]} b 板面坐标
   * @param {{k?:number, sag?:number, color?:string, width?:number, alpha?:number}} [o] sag 下垂量（占线长的比例，缺省 0.06）
   */
  B.string = function (ctx, s, a, b, o = {}) {
    const k = wk.clamp(o.k ?? 1), al = o.alpha ?? 1;
    if (k <= 0 || al <= 0) return;
    const pull = wk.ease.cubicInOut(wk.seg(k, 0, 0.75)), rel = wk.seg(k, 0.75, 1);
    const end = [wk.lerp(a[0], b[0], pull), wk.lerp(a[1], b[1], pull)];
    const sag = (o.sag ?? 0.06) * (0.15 + 0.85 * wk.ease.cubicOut(rel)) * (1 + 0.18 * Math.sin(rel * Math.PI * 3) * (1 - rel));
    const pts = sagCurve(a, end, sag), w = (o.width ?? 4.6) * s.u, col = o.color || P.red;
    const path = (dx, dy) => { ctx.beginPath(); pts.forEach((q, i) => (i ? ctx.lineTo(q[0] + dx, q[1] + dy) : ctx.moveTo(q[0] + dx, q[1] + dy))); };
    ctx.save();
    ctx.globalAlpha *= al;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(26,10,2,0.32)'; ctx.lineWidth = w * 1.3; path(4 * s.u, 9 * s.u); ctx.stroke();
    ctx.strokeStyle = shade(col, 0.7); ctx.lineWidth = w * 1.2; path(0, 0); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = w; path(0, 0); ctx.stroke();
    ctx.strokeStyle = K.rgba(P.redHi, 0.85); ctx.lineWidth = w * 0.35; ctx.setLineDash([w * 1.2, w * 1.6]); path(-w * 0.15, -w * 0.2); ctx.stroke();
    ctx.restore();
    if (k < 0.75) { ctx.save(); ctx.fillStyle = shade(col, 0.6); ctx.beginPath(); ctx.arc(end[0], end[1], w * 0.9, 0, TAU); ctx.fill(); ctx.restore(); }
  };
  /**
   * 红笔圈：马克笔绕 (x, y) 画一圈多一点的椭圆，起笔收笔错开，笔触半透明、两遍略错开。
   * @param {CanvasRenderingContext2D} ctx @param {object} s
   * @param {{x:number, y:number, rx:number, ry:number, k?:number, color?:string, width?:number, seed?:number, rot?:number}} o
   */
  B.circle = function (ctx, s, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const r = wk.rng(o.seed ?? 5), a0 = r.range(-2.6, -2.0), ph = r() * TAU, N = 90, n = Math.max(2, Math.round(N * wk.ease.cubicInOut(k))), w = (o.width ?? 9) * s.u;
    const pt = (f, d) => { const a = a0 + f * TAU * 1.12, q = 1 + 0.06 * (f - 0.5) + 0.03 * Math.sin(a * 2 + ph) + d; const x = Math.cos(a) * o.rx * q, y = Math.sin(a) * o.ry * q, c = Math.cos(o.rot ?? 0), sn = Math.sin(o.rot ?? 0); return [o.x + x * c - y * sn, o.y + x * sn + y * c]; };
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [d, al, wm] of [[0, 0.82, 1], [0.012, 0.4, 0.6]]) {
      ctx.strokeStyle = K.rgba(o.color || P.marker, al); ctx.lineWidth = w * wm;
      ctx.beginPath();
      for (let i = 0; i <= n; i++) { const q = pt(i / N, d); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }
      ctx.stroke();
    }
    ctx.restore();
  };
  /**
   * 红笔箭头：手绘的一道弧线加箭头，k 0..1 画出。
   * @param {CanvasRenderingContext2D} ctx @param {object} s @param {number[][]} pts 控制点（板面坐标）
   * @param {{k?:number, color?:string, width?:number}} [o]
   */
  B.arrow = function (ctx, s, pts, o = {}) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const sm = K.smoothPath(pts, 3 * s.u), n = Math.max(2, Math.round(sm.pts.length * k)), q = sm.pts.slice(0, n), w = (o.width ?? 6) * s.u;
    ctx.save();
    ctx.strokeStyle = K.rgba(o.color || P.marker, 0.85); ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); q.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke();
    if (k > 0.85 && q.length > 3) {
      const e = q[q.length - 1], b = q[Math.max(0, q.length - 6)], ang = Math.atan2(e[1] - b[1], e[0] - b[0]), L = w * 3.2;
      ctx.beginPath(); ctx.moveTo(e[0] - Math.cos(ang - 0.5) * L, e[1] - Math.sin(ang - 0.5) * L); ctx.lineTo(e[0], e[1]); ctx.lineTo(e[0] - Math.cos(ang + 0.5) * L, e[1] - Math.sin(ang + 0.5) * L); ctx.stroke();
    }
    ctx.restore();
  };

  // ---------- 收尾 ----------
  /** 「示意」角标（屏幕右上，view 之外画）：一小片白纸、胶带、黑字。 */
  B.sample = function (ctx, s, o = {}) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const u = s.u, text = o.text || '示意', fs = 24 * u;
    ctx.save();
    ctx.globalAlpha *= k;
    ctx.font = wk.font(SANS, fs, '700');
    const tw = ctx.measureText(text).width + 30 * u, h = 44 * u, x = s.W - 0.035 * s.W - tw, y = 0.05 * s.H;
    ctx.translate(x + tw / 2, y + h / 2); ctx.rotate(0.03);
    ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 8 * u; ctx.shadowOffsetY = 4 * u;
    ctx.fillStyle = P.paper; ctx.fillRect(-tw / 2, -h / 2, tw, h);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = P.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 2 * u);
    B.tape(ctx, s, { x: 0, y: -h / 2, w: 56 * u, h: 18 * u, rot: -0.05, seed: 3 });
    ctx.restore();
  };
  /** 画面收尾（view 之外、示意角标之前）：四角暗角与一层细颗粒（缓存）。 */
  B.finish = function (ctx, s) {
    ctx.drawImage(K.cached(`board-vig:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      const v = g.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.38, w / 2, h * 0.45, Math.hypot(w, h) * 0.62);
      v.addColorStop(0, 'rgba(10,4,0,0)'); v.addColorStop(1, 'rgba(10,4,0,0.55)');
      g.fillStyle = v; g.fillRect(0, 0, w, h);
      const r = wk.rng(77), n = Math.round((w * h) / 90);
      for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,240,220,0.05)' : 'rgba(0,0,0,0.06)'; g.fillRect(r() * w, r() * h, 1.5, 1.5); }
    }), 0, 0);
  };
})();
