/* 像素小人录屏 · 风格积木 —— 挂在 wk.mascot 下。依赖 wk.c2d、wk.px（pixel）。
 * 像素小人录屏的画面：一个干净的、矢量清晰的软件界面（像录屏），上面走着一个大颗像素的小机器人，
 * 它走到按钮边指一指、按一下，头顶冒出像素对话气泡；界面与小人分属两种质感，对比鲜明。
 * 界面用实际像素坐标（已乘 s.u）；小人用像素格，scale 决定一格多大。
 */
(function () {
  'use strict';
  const X = wk.px;
  const M = (wk.mascot = {});
  const TAU = Math.PI * 2;
  // 回弹缓动（略过头再回来）
  const backOut = (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);

  /** 界面与小人颜色（STYLE.md「2. 色彩」） */
  M.palette = {
    desk: '#E9ECF2', win: '#FFFFFF', bar: '#F3F4F7', line: '#E1E4EA', text: '#2B2F38', sub: '#8A90A0', accent: '#4C6FFF', accentSoft: '#E6EBFF', ok: '#22B07D', warn: '#FFB020',
    bot: '#FF7A45', botDark: '#C2502A', botFace: '#FFF4E8', botEye: '#1E1E28', botAntenna: '#FFD23F',
  };
  const P = M.palette;

  /** 桌面背景（每帧第一句）。 */
  M.desk = function (ctx, s) {
    ctx.fillStyle = P.desk;
    ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3);
  };

  /** 应用窗口：圆角白窗、标题栏三个圆点与标题、投影。 */
  M.window = function (ctx, s, r, title) {
    const u = s.u;
    ctx.save();
    ctx.shadowColor = 'rgba(30,40,70,0.15)';
    ctx.shadowBlur = 40 * u;
    ctx.shadowOffsetY = 12 * u;
    ctx.fillStyle = P.win;
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 18 * u); ctx.fill();
    ctx.restore();
    ctx.fillStyle = P.bar;
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, 56 * u, [18 * u, 18 * u, 0, 0]); ctx.fill();
    ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(r.x + 28 * u + i * 24 * u, r.y + 28 * u, 7 * u, 0, TAU); ctx.fill(); });
    ctx.fillStyle = P.text;
    ctx.font = wk.font('Noto Sans SC', Math.round(22 * u), '600');
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, r.x + r.w / 2, r.y + 28 * u);
  };

  /** 文字（界面用，清晰矢量）。 */
  M.text = function (ctx, text, x, y, o) {
    ctx.fillStyle = o.color || P.text;
    ctx.font = wk.font('Noto Sans SC', Math.round(o.size), o.weight || '400');
    ctx.textAlign = o.align || 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y);
  };

  /** 按钮：圆角实心或描边，pressed 时变暗下沉，hover 时外发光。 */
  M.button = function (ctx, s, r, label, o = {}) {
    const u = s.u, d = (o.pressed ?? 0) * 3 * u;
    ctx.save();
    if ((o.hover ?? 0) > 0) { ctx.shadowColor = `rgba(76,111,255,${0.45 * o.hover})`; ctx.shadowBlur = 24 * u; }
    ctx.fillStyle = o.ghost ? P.accentSoft : P.accent;
    ctx.globalAlpha = 1 - 0.15 * (o.pressed ?? 0);
    ctx.beginPath(); ctx.roundRect(r.x, r.y + d, r.w, r.h, 12 * u); ctx.fill();
    ctx.restore();
    M.text(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + d, { size: 22 * u, color: o.ghost ? P.accent : '#FFFFFF', weight: '600', align: 'center' });
  };

  /**
   * 月历：7 列 × 5 行的格子、星期标题、当天高亮；events 为 [{day, text, color, k}] 在格子里出现。
   */
  M.calendar = function (ctx, s, r, o = {}) {
    const u = s.u, cw = r.w / 7, ch = (r.h - 40 * u) / 5;
    ['一', '二', '三', '四', '五', '六', '日'].forEach((d, i) => M.text(ctx, d, r.x + cw * (i + 0.5), r.y + 16 * u, { size: 18 * u, color: P.sub, align: 'center' }));
    ctx.strokeStyle = P.line;
    ctx.lineWidth = 1.5 * u;
    for (let j = 0; j <= 5; j++) { ctx.beginPath(); ctx.moveTo(r.x, r.y + 40 * u + j * ch); ctx.lineTo(r.x + r.w, r.y + 40 * u + j * ch); ctx.stroke(); }
    for (let i = 0; i <= 7; i++) { ctx.beginPath(); ctx.moveTo(r.x + i * cw, r.y + 40 * u); ctx.lineTo(r.x + i * cw, r.y + r.h); ctx.stroke(); }
    for (let d = 1; d <= 31; d++) {
      const i = (d + 1) % 7, j = Math.floor((d + 1) / 7), x = r.x + i * cw, y = r.y + 40 * u + j * ch;
      if (d === o.today) { ctx.fillStyle = P.accent; ctx.beginPath(); ctx.arc(x + 22 * u, y + 20 * u, 14 * u, 0, TAU); ctx.fill(); }
      M.text(ctx, String(d), x + 22 * u, y + 20 * u, { size: 16 * u, color: d === o.today ? '#FFFFFF' : P.text, align: 'center' });
    }
    for (const ev of o.events || []) {
      const k = wk.clamp(ev.k ?? 1);
      if (k <= 0) continue;
      const i = (ev.day + 1) % 7, j = Math.floor((ev.day + 1) / 7), x = r.x + i * cw + 6 * u, y = r.y + 40 * u + j * ch + 40 * u;
      ctx.save();
      ctx.globalAlpha = k;
      ctx.translate(x, y);
      ctx.scale(0.8 + 0.2 * backOut(k), 0.8 + 0.2 * backOut(k));
      ctx.fillStyle = ev.color || P.accent;
      ctx.beginPath(); ctx.roundRect(0, 0, cw - 12 * u, 26 * u, 6 * u); ctx.fill();
      M.text(ctx, ev.text, 8 * u, 13 * u, { size: 15 * u, color: '#FFFFFF', weight: '600' });
      ctx.restore();
    }
  };

  /** 弹出对话框：遮罩 + 卡片 + 标题 + 输入框（typed 已输入字数，光标闪烁）+ 按钮。k 0..1 弹出。 */
  M.dialog = function (ctx, s, r, o) {
    const u = s.u, k = wk.clamp(o.k ?? 1);
    if (k <= 0) return null;
    ctx.save();
    ctx.globalAlpha = k;
    ctx.fillStyle = 'rgba(20,24,40,0.25)';
    ctx.fillRect(o.mask.x, o.mask.y, o.mask.w, o.mask.h);
    const e = 0.9 + 0.1 * backOut(k);
    ctx.translate(r.x + r.w / 2, r.y + r.h / 2);
    ctx.scale(e, e);
    ctx.translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
    ctx.shadowColor = 'rgba(30,40,70,0.2)';
    ctx.shadowBlur = 30 * u;
    ctx.fillStyle = P.win;
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 16 * u); ctx.fill();
    ctx.shadowColor = 'transparent';
    M.text(ctx, o.title, r.x + 32 * u, r.y + 44 * u, { size: 26 * u, weight: '700' });
    const ix = r.x + 32 * u, iy = r.y + 84 * u, iw = r.w - 64 * u, ih = 56 * u;
    ctx.strokeStyle = (o.focus ?? 0) > 0 ? P.accent : P.line;
    ctx.lineWidth = 2.5 * u;
    ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 10 * u); ctx.stroke();
    const shown = [...o.value].slice(0, o.typed ?? 0).join('');
    M.text(ctx, shown || o.placeholder, ix + 18 * u, iy + ih / 2, { size: 22 * u, color: shown ? P.text : P.sub });
    if ((o.focus ?? 0) > 0 && Math.floor(s.gt * 2.4) % 2 === 0) {
      ctx.font = wk.font('Noto Sans SC', Math.round(22 * u));
      const w = shown ? ctx.measureText(shown).width : 0;
      ctx.fillStyle = P.accent;
      ctx.fillRect(ix + 18 * u + w + 2 * u, iy + 14 * u, 2.5 * u, ih - 28 * u);
    }
    ctx.restore();
    return { ok: { x: r.x + r.w - 32 * u - 120 * u, y: r.y + r.h - 76 * u, w: 120 * u, h: 48 * u }, input: { x: ix, y: iy, w: iw, h: ih } };
  };

  const BOT = {
    idle: ['......y.......', '......y.......', '....oooooo....', '...oooooooo...', '..offffffffo..', '..ofeffffefo..', '..offffffffo..', '..offfmmfffo..', '...oooooooo...', '....dddddd....', '..oooooooooo..', '..oooooooooo..', '...oo....oo...', '...dd....dd...'],
    walk: ['......y.......', '......y.......', '....oooooo....', '...oooooooo...', '..offffffffo..', '..ofeffffefo..', '..offffffffo..', '..offfmmfffo..', '...oooooooo...', '....dddddd....', '..oooooooooo..', '..oooooooooo..', '..oo......oo..', '..dd.......dd.'],
    point: ['......y.......', '......y.......', '....oooooo....', '...oooooooo...', '..offffffffo..', '..offeffffeo..', '..offffffffo..', '..offfmmfffo..', '...oooooooo...', '....dddddd....', '..oooooooooooo', '..oooooooooo..', '...oo....oo...', '...dd....dd...'],
    jump: ['..y.......y...', '...y.....y....', '....oooooo....', '...oooooooo...', '..offffffffo..', '..ofeffffefo..', '..offffffffo..', '..offmmmmffo..', '...oooooooo...', 'oo..dddddd..oo', '.oooooooooooo.', '..oooooooooo..', '...oo....oo...', '..dd......dd..'],
  };
  /**
   * 小机器人（14×14 像素格）：pose 'idle' | 'walk' | 'point' | 'jump'，scale 为一格的实际像素。
   * (x, y) 为脚底中点。
   */
  M.bot = function (ctx, x, y, pose, scale, flip) {
    const rows = BOT[pose] || BOT.idle;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    X.sprite(ctx, rows, { y: P.botAntenna, o: P.bot, d: P.botDark, f: P.botFace, e: P.botEye, m: P.botDark }, Math.round(x - 7 * scale), Math.round(y - 14 * scale), { scale: Math.max(1, Math.round(scale)), flip });
    ctx.restore();
  };

  /**
   * 像素对话气泡：在小人头顶，白底黑边的像素框，里面是硬边中文；k 0..1 弹出，count 逐字。
   * 先画在一张小缓冲上，再最近邻放大。
   */
  M.bubble = function (ctx, s, text, x, y, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const chars = [...text], n = Math.ceil(chars.length * wk.clamp(o.count ?? 1));
    const bw = chars.length * 12 + 12, bh = 22;
    const buf = X.buffer(bw, bh + 5, null, 'bubble'), g = buf.ctx;
    X.box(g, 0, 0, bw, bh, { bg: '#FFFFFF', border: P.botEye });
    X.rect(g, 10, bh - 1, 6, 2, '#FFFFFF'); X.rect(g, 10, bh, 5, 1, P.botEye); X.rect(g, 11, bh + 1, 3, 2, P.botEye);
    X.cjk(g, chars.slice(0, n).join(''), 6, 4, { size: 11, color: P.botEye });
    const sc = Math.max(1, Math.round(o.scale)) * (0.6 + 0.4 * backOut(k));
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(buf.canvas, Math.round(x - 13 * sc), Math.round(y - (bh + 5) * sc), Math.round(bw * sc), Math.round((bh + 5) * sc));
    ctx.restore();
  };

  /** 以画内点为中心推拉（主画布）。 */
  M.view = function (ctx, s, v) { ctx.translate(s.W / 2, s.H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy); };
  M.blend = function (a, b, k) { return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; };
})();
