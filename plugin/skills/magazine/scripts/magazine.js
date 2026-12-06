/* 杂志版式 · 风格积木 —— 挂在 wk.magazine 下。依赖 wk.c2d、wk.vg（svg-gsap）。
 * 杂志跨页的画面：左页一张满版大图，右页是栏目标签、衬线大标题、导语、署名、带首字下沉的两栏正文、
 * 一句引文和页码；元素按阅读顺序进场：图从遮罩里揭开，标题逐行升起，正文一行行排出。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const V = wk.vg;
  const M = (wk.magazine = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  M.palette = { paper: '#F6F1E7', ink: '#1D1B19', accent: '#C8553D', teal: '#2F4858', gray: '#8E877A', rule: '#CFC8BA', peach: '#F2B880' };
  const P = M.palette;

  /** 跨页纸面（缓存）：纸纹 + 中缝的柔和阴影。 */
  M.paper = function (ctx, s) {
    const img = wk.c2d.cached(`mag-paper:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.drawImage(wk.c2d.paper(w, h, { color: P.paper, seed: 23, fibers: 60, grain: 0.03, mottle: 0.02 }), 0, 0);
      const gr = g.createLinearGradient(w / 2 - 60 * s.u, 0, w / 2 + 60 * s.u, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,0.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(w / 2 - 60 * s.u, 0, 120 * s.u, h);
    });
    ctx.fillStyle = P.paper; ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3);
    ctx.drawImage(img, 0, 0);
  };

  /**
   * 大图：在矩形 r 里画一幅插画（draw 在裁切区内绘制），k 0..1 由遮罩自下而上揭开，内容同时略微放大归位。
   * @param {CanvasRenderingContext2D} ctx @param {{x:number,y:number,w:number,h:number}} r @param {number} k @param {(ctx:CanvasRenderingContext2D)=>void} draw
   */
  M.photo = function (ctx, r, k, draw) {
    V.reveal(ctx, r, wk.ease.cubicInOut(wk.clamp(k)), 'up', (c) => {
      c.save();
      c.beginPath(); c.rect(r.x, r.y, r.w, r.h); c.clip();
      const z = 1 + 0.08 * (1 - wk.ease.cubicOut(wk.clamp(k)));
      c.translate(r.x + r.w / 2, r.y + r.h / 2); c.scale(z, z); c.translate(-(r.x + r.w / 2), -(r.y + r.h / 2));
      draw(c);
      c.restore();
    });
  };

  /**
   * 城市黄昏插画：天空渐变、落日、远山、参差的房屋剪影（窗灯按 lit 亮起）、河面倒影。
   * @param {CanvasRenderingContext2D} ctx @param {{x:number,y:number,w:number,h:number}} r @param {{sun?:number, lit?:number, t?:number, u:number}} o sun 0..1 落日下沉
   */
  M.cityscape = function (ctx, r, o) {
    const u = o.u, sun = o.sun ?? 0, lit = o.lit ?? 0;
    const sky = ctx.createLinearGradient(0, r.y, 0, r.y + r.h * 0.75);
    sky.addColorStop(0, P.teal); sky.addColorStop(0.6, '#D98C6A'); sky.addColorStop(1, P.peach);
    ctx.fillStyle = sky; ctx.fillRect(r.x, r.y, r.w, r.h);
    const sx = r.x + r.w * 0.66, sy = r.y + r.h * (0.42 + 0.2 * sun);
    const gl = ctx.createRadialGradient(sx, sy, 0, sx, sy, r.w * 0.5);
    gl.addColorStop(0, 'rgba(255,225,170,0.7)'); gl.addColorStop(1, 'rgba(255,225,170,0)');
    ctx.fillStyle = gl; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = '#FBE3B0'; ctx.beginPath(); ctx.arc(sx, sy, r.w * 0.07, 0, TAU); ctx.fill();
    // 远山
    ctx.fillStyle = '#8B6F7A'; ctx.beginPath(); ctx.moveTo(r.x, r.y + r.h * 0.7);
    for (let i = 0; i <= 12; i++) ctx.lineTo(r.x + (i / 12) * r.w, r.y + r.h * (0.6 + 0.05 * Math.sin(i * 1.3) + 0.03 * Math.sin(i * 2.9)));
    ctx.lineTo(r.x + r.w, r.y + r.h * 0.74); ctx.lineTo(r.x, r.y + r.h * 0.74); ctx.closePath(); ctx.fill();
    // 房屋
    const rnd = wk.rng(31), ground = r.y + r.h * 0.76;
    let x = r.x - 10 * u, i = 0;
    while (x < r.x + r.w) {
      const w = rnd.range(46, 90) * u, h = rnd.range(0.12, 0.3) * r.h, roof = rnd() < 0.5;
      ctx.fillStyle = i % 2 ? '#2B3440' : '#3A3F4C';
      ctx.fillRect(x, ground - h, w, h);
      if (roof) { ctx.beginPath(); ctx.moveTo(x - 4 * u, ground - h); ctx.lineTo(x + w / 2, ground - h - 26 * u); ctx.lineTo(x + w + 4 * u, ground - h); ctx.closePath(); ctx.fill(); }
      for (let wy = ground - h + 16 * u; wy < ground - 20 * u; wy += 26 * u) for (let wx = x + 10 * u; wx < x + w - 14 * u; wx += 22 * u) {
        const on = rnd() < 0.75, order = rnd();
        if (on && order < lit) { ctx.fillStyle = '#FFD890'; ctx.fillRect(wx, wy, 9 * u, 12 * u); ctx.fillStyle = i % 2 ? '#2B3440' : '#3A3F4C'; }
      }
      // 钟楼
      if (i === 3) { ctx.fillStyle = '#2B3440'; ctx.fillRect(x + w * 0.3, ground - h - 90 * u, w * 0.4, 90 * u); ctx.beginPath(); ctx.moveTo(x + w * 0.24, ground - h - 90 * u); ctx.lineTo(x + w * 0.5, ground - h - 130 * u); ctx.lineTo(x + w * 0.76, ground - h - 90 * u); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#FBE3B0'; ctx.beginPath(); ctx.arc(x + w * 0.5, ground - h - 62 * u, 10 * u, 0, TAU); ctx.fill(); }
      x += w + rnd.range(-4, 8) * u; i++;
    }
    // 河
    const rv = ctx.createLinearGradient(0, ground, 0, r.y + r.h);
    rv.addColorStop(0, '#C9866C'); rv.addColorStop(1, P.teal);
    ctx.fillStyle = rv; ctx.fillRect(r.x, ground, r.w, r.y + r.h - ground);
    ctx.fillStyle = 'rgba(255,225,170,0.55)';
    for (let j = 0; j < 9; j++) { const yy = ground + 14 * u + j * 18 * u, ww = (60 - j * 5) * u + Math.sin((o.t ?? 0) * 1.5 + j) * 10 * u; ctx.fillRect(sx - ww / 2, yy, ww, 4 * u); }
  };

  /** 栏目标签：小号大写字 + 前面一段短横线。 */
  M.label = function (ctx, text, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    ctx.fillStyle = o.color || P.accent;
    ctx.fillRect(o.x, o.y - o.size * 0.36, 44 * o.u * wk.ease.cubicOut(k), 3 * o.u);
    V.line(ctx, text, { x: o.x + 60 * o.u, y: o.y, size: o.size, family: 'Inter', weight: '700', tracking: 0.14, color: o.color || P.accent, rise: wk.seg(k, 0.3, 1) });
  };

  /** 大标题：衬线显示字体，多行逐行升起。返回最后一行基线。 */
  M.headline = function (ctx, lines, o) {
    lines.forEach((ln, i) => V.line(ctx, ln, { x: o.x, y: o.y + i * o.size * (o.lead ?? 1.12), size: o.size, family: 'ZCOOL XiaoWei', color: o.color || P.ink, rise: wk.stagger(o.k ?? 1, i, lines.length, 0, 1, 0.5) }));
    return o.y + (lines.length - 1) * o.size * (o.lead ?? 1.12);
  };

  /** 首字下沉：一个大字（强调色），回弹出现。 */
  M.dropcap = function (ctx, ch, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(V.backOut(k, 1.6), V.backOut(k, 1.6));
    ctx.font = V.font('ZCOOL XiaoWei', o.size);
    ctx.textBaseline = 'top';
    ctx.fillStyle = o.color || P.accent;
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  };

  /**
   * 分栏正文：把一段文字排进 cols 栏（每栏 rows 行），第一栏前 indent.lines 行缩进 indent.w（给首字下沉让位），逐行升起。
   * @param {CanvasRenderingContext2D} ctx @param {string} text
   * @param {{x:number, y:number, w:number, gap:number, cols:number, rows:number, size:number, lead?:number, indent?:{lines:number,w:number}, k?:number, color?:string}} o y 为第一行基线
   */
  M.flow = function (ctx, text, o) {
    ctx.save();
    ctx.font = V.font('Noto Sans SC', o.size, '400');
    const lines = [], hang = '，。、；：！？」』）';
    let col = 0, row = 0, cur = '';
    const limit = () => o.w - (o.indent && col === 0 && row < o.indent.lines ? o.indent.w : 0);
    const push = () => { lines.push({ text: cur, col, row }); row++; if (row >= o.rows) { col++; row = 0; } cur = ''; };
    for (const ch of text) {
      if (cur && ctx.measureText(cur + ch).width > limit() && !hang.includes(ch)) push();
      if (col >= o.cols) break;
      cur += ch;
    }
    if (cur && col < o.cols) push();
    ctx.restore();
    const lead = (o.lead ?? 1.7) * o.size;
    lines.forEach((ln, i) => {
      const ind = o.indent && ln.col === 0 && ln.row < o.indent.lines ? o.indent.w : 0;
      V.line(ctx, ln.text, { x: o.x + ln.col * (o.w + o.gap) + ind, y: o.y + ln.row * lead, size: o.size, family: 'Noto Sans SC', weight: '400', color: o.color || P.ink, rise: wk.stagger(o.k ?? 1, i, lines.length, 0, 1, 0.7) });
    });
    return lines;
  };

  /** 引文：左侧一道强调色竖线，衬线大字，从左滑入。 */
  M.pullquote = function (ctx, text, o) {
    const k = wk.clamp(o.k ?? 1);
    if (k <= 0) return;
    const e = wk.ease.cubicOut(k);
    ctx.save();
    ctx.globalAlpha = e;
    ctx.translate((1 - e) * -40 * o.u, 0);
    ctx.fillStyle = P.accent;
    ctx.fillRect(o.x, o.y - o.size * 0.9, 5 * o.u, o.size * 1.2);
    ctx.font = V.font('ZCOOL XiaoWei', o.size);
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = o.color || P.teal;
    ctx.fillText(text, o.x + 24 * o.u, o.y);
    ctx.restore();
  };

  /** 页码与刊名：左页左下、右页右下。 */
  M.folio = function (ctx, s, left, right, name, k = 1) {
    if (k <= 0) return;
    const u = s.u, y = s.H - 54 * u;
    ctx.save();
    ctx.globalAlpha = wk.clamp(k);
    ctx.font = V.font('Inter', 18 * u, '600');
    ctx.textBaseline = 'middle';
    ctx.fillStyle = P.gray;
    ctx.textAlign = 'left'; ctx.fillText(`${left}   ${name}`, 70 * u, y);
    ctx.textAlign = 'right'; ctx.fillText(`${name}   ${right}`, s.W - 70 * u, y);
    ctx.restore();
  };

  /** 小字（图注、署名）：整行升起。 */
  M.small = (ctx, text, o) => V.line(ctx, text, { family: 'Noto Sans SC', weight: '400', color: P.gray, ...o });
})();
