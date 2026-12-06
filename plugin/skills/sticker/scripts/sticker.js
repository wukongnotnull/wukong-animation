/* 表情包贴纸 · 风格积木 —— 挂在 wk.sticker 下。依赖 wk.c2d（canvas2d）。
 * 表情包贴纸的画面：浅色波点底上，一张张带白色模切边和投影的贴纸；贴纸里是一个圆滚滚的小团子配一个粗体词，
 * 表情只有两帧来回跳（像动图表情），整张贴纸再弹出、摇晃、抖动。示范角色是原创的"芽团"。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const K = (wk.sticker = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  K.palette = { bg: '#FFF3E0', dot: '#FFE3BC', body: '#FFFDF6', line: '#4A3B36', blush: '#FFA9A9', sprout: '#6CC06A', red: '#FF5A5F', yellow: '#FFC93C', blue: '#4DA8FF', pink: '#FF8FB3', purple: '#9B7BFF', white: '#FFFFFF' };
  const P = K.palette;

  /** 波点底（缓存，每帧第一句）。 */
  K.bg = function (ctx, s) {
    const img = wk.c2d.cached(`sticker-bg:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.bg; g.fillRect(0, 0, w, h);
      g.fillStyle = P.dot;
      const p = 90 * s.u;
      for (let j = 0; j * p < h + p; j++) for (let i = 0; i * p < w + p; i++) { g.beginPath(); g.arc(i * p + (j % 2) * p * 0.5, j * p, 11 * s.u, 0, TAU); g.fill(); }
    });
    ctx.fillStyle = P.bg; ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3);
    ctx.drawImage(img, 0, 0);
  };

  /** 弹出曲线：0..1 → 先冲过 1 再回落（贴纸、星星出场用）。 */
  K.pop = function (k) { k = wk.clamp(k); const c = 2.2; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };

  const heart = (g, x, y, r) => { g.beginPath(); g.moveTo(x, y + r * 0.9); g.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4); g.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); g.closePath(); };
  const star = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU - Math.PI / 2, rr = i % 2 ? r * 0.38 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); };

  /**
   * 芽团（原创）：画在 g 的原点，R 为身体半径。face 为 smile / happy / laugh / wink / sleep / cry / love；
   * arm 为 down / up / wave / salute / cheek；f 为动图的第几帧（0 或 1），两帧之间只差一点点。
   */
  K.blob = function (g, R, o = {}) {
    const f = o.f ? 1 : 0, face = o.face || 'smile', arm = o.arm || 'down', lw = 0.07 * R;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.strokeStyle = P.line; g.lineWidth = lw;
    const oval = (x, y, rx, ry, rot, fill) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU); g.fillStyle = fill; g.fill(); g.stroke(); };
    const bob = f ? 0.03 * R : 0;
    g.translate(0, bob);
    for (const sx of [-1, 1]) oval(sx * 0.36 * R, 0.96 * R - bob, 0.2 * R, 0.1 * R, 0, P.body);
    if (arm === 'down') for (const sx of [-1, 1]) oval(sx * 0.93 * R, 0.28 * R, 0.14 * R, 0.22 * R, sx * 0.5, P.body);
    if (arm === 'up') for (const sx of [-1, 1]) oval(sx * 0.9 * R, (-0.38 - f * 0.08) * R, 0.14 * R, 0.24 * R, -sx * 0.6, P.body);
    if (arm === 'wave') { oval(-0.93 * R, 0.28 * R, 0.14 * R, 0.22 * R, -0.5, P.body); oval(0.95 * R, -0.42 * R, 0.14 * R, 0.25 * R, f ? -0.9 : -0.3, P.body); }
    if (arm === 'salute') oval(-0.93 * R, 0.28 * R, 0.14 * R, 0.22 * R, -0.5, P.body);
    // 芽
    g.beginPath(); g.moveTo(0, -0.84 * R); g.quadraticCurveTo(-0.04 * R, -1.0 * R, 0.02 * R, -1.12 * R); g.stroke();
    oval(-0.17 * R, -1.2 * R, 0.2 * R, 0.1 * R, 0.5 + f * 0.12, P.sprout); oval(0.21 * R, -1.22 * R, 0.2 * R, 0.1 * R, -0.5 - f * 0.12, P.sprout);
    // 身体
    oval(0, 0.05 * R, R, 0.92 * R, 0, P.body);
    // 腮红
    g.fillStyle = P.blush; g.globalAlpha = 0.75; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * 0.58 * R, 0.16 * R, 0.15 * R, 0.09 * R, 0, 0, TAU); g.fill(); } g.globalAlpha = 1;
    // 脸
    const ex = 0.33 * R, ey = -0.08 * R;
    const dot = (x) => { g.fillStyle = P.line; g.beginPath(); g.arc(x, ey, 0.075 * R, 0, TAU); g.fill(); };
    const arcEye = (x, up) => { g.beginPath(); if (up) g.arc(x, ey + 0.06 * R, 0.11 * R, Math.PI * 1.15, Math.PI * 1.85); else g.arc(x, ey - 0.06 * R, 0.11 * R, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); };
    const mouthD = (w, h) => { g.beginPath(); g.moveTo(-w, 0.16 * R); g.lineTo(w, 0.16 * R); g.quadraticCurveTo(w * 0.9, 0.16 * R + h * 1.5, 0, 0.16 * R + h * 1.2); g.quadraticCurveTo(-w * 0.9, 0.16 * R + h * 1.5, -w, 0.16 * R); g.closePath(); g.fillStyle = P.red; g.fill(); g.stroke(); };
    const smile = () => { g.beginPath(); g.arc(0, 0.1 * R, 0.15 * R, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke(); };
    if (face === 'smile') { dot(-ex); dot(ex); smile(); }
    else if (face === 'happy') { arcEye(-ex, true); arcEye(ex, true); mouthD(0.16 * R, (0.14 + f * 0.04) * R); }
    else if (face === 'wink') { dot(-ex); arcEye(ex, true); smile(); g.fillStyle = P.yellow; star(g, 0.66 * R, -0.42 * R, (0.15 + f * 0.04) * R); g.fill(); g.lineWidth = lw * 0.6; g.stroke(); g.lineWidth = lw; }
    else if (face === 'laugh') {
      for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * (ex + 0.1 * R), ey - 0.1 * R); g.lineTo(sx * (ex - 0.08 * R), ey); g.lineTo(sx * (ex + 0.1 * R), ey + 0.1 * R); g.stroke(); }
      mouthD(0.26 * R, (0.2 + f * 0.06) * R);
      g.fillStyle = P.blue; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(sx * (0.62 + f * 0.1) * R, (-0.2 - f * 0.12) * R, 0.06 * R, 0.1 * R, sx * 0.6, 0, TAU); g.fill(); }
    } else if (face === 'sleep') {
      for (const sx of [-1, 1]) arcEye(sx * ex, false);
      g.beginPath(); g.ellipse(0, 0.2 * R, 0.06 * R, (0.07 + f * 0.03) * R, 0, 0, TAU); g.stroke();
    } else if (face === 'cry') {
      g.fillStyle = P.blue; for (const sx of [-1, 1]) g.fillRect(sx * ex - 0.07 * R, ey, 0.14 * R, (0.62 + f * 0.12) * R);
      for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(sx * ex - 0.13 * R, ey); g.lineTo(sx * ex + 0.13 * R, ey); g.stroke(); }
      g.beginPath(); g.moveTo(-0.14 * R, 0.24 * R); g.quadraticCurveTo(-0.07 * R, 0.14 * R, 0, 0.24 * R); g.quadraticCurveTo(0.07 * R, 0.34 * R, 0.14 * R, 0.24 * R); g.stroke();
    } else if (face === 'love') {
      g.fillStyle = P.pink; for (const sx of [-1, 1]) { heart(g, sx * ex, ey, (0.13 + f * 0.025) * R); g.fill(); }
      mouthD(0.14 * R, 0.13 * R);
    }
    if (arm === 'salute') oval((0.8 - f * 0.03) * R, (-0.4 - f * 0.03) * R, 0.13 * R, 0.3 * R, 1.0, P.body);
    if (arm === 'cheek') for (const sx of [-1, 1]) oval(sx * 0.62 * R, 0.36 * R, 0.16 * R, 0.16 * R, 0, P.body);
    g.restore();
  };

  /** 贴纸上的小道具：kind 为 heart / star / zzz / drop / check，画在 g 上（描深色边）。 */
  K.prop = function (g, kind, x, y, r) {
    g.save(); g.lineJoin = 'round'; g.strokeStyle = P.line; g.lineWidth = Math.max(1, r * 0.16);
    if (kind === 'heart') { heart(g, x, y, r); g.fillStyle = P.pink; g.fill(); g.stroke(); }
    else if (kind === 'star') { star(g, x, y, r); g.fillStyle = P.yellow; g.fill(); g.stroke(); }
    else if (kind === 'drop') { g.beginPath(); g.moveTo(x, y - r * 1.3); g.quadraticCurveTo(x + r * 1.1, y + r * 0.3, x, y + r); g.quadraticCurveTo(x - r * 1.1, y + r * 0.3, x, y - r * 1.3); g.closePath(); g.fillStyle = P.blue; g.fill(); g.stroke(); }
    else if (kind === 'check') { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = P.sprout; g.fill(); g.stroke(); g.strokeStyle = P.white; g.lineCap = 'round'; g.lineWidth = r * 0.3; g.beginPath(); g.moveTo(x - r * 0.45, y + r * 0.02); g.lineTo(x - r * 0.1, y + r * 0.38); g.lineTo(x + r * 0.48, y - r * 0.34); g.stroke(); }
    else if (kind === 'zzz') { g.font = wk.font('Noto Sans SC', Math.round(r * 1.6), '900'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = r * 0.36; g.strokeText('Z', x, y); g.fillStyle = P.purple; g.fillText('Z', x, y); }
    g.restore();
  };

  /** 贴纸上的词：特粗圆润的字，彩色填充加深色粗描边。 */
  K.word = function (g, text, x, y, size, color) {
    g.save();
    g.font = wk.font('Noto Sans SC', Math.round(size), '900'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = P.line; g.lineWidth = size * 0.2; g.strokeText(text, x, y);
    g.fillStyle = color || P.yellow; g.fillText(text, x, y);
    g.restore();
  };

  /**
   * 模切贴纸：把 draw(g, size) 画出的内容加一圈白边，缓存成一张图（key 相同只画一次）。返回画布。
   * draw 里以 (size/2, size/2) 为中心作画，四周留出 border 的空位。
   */
  K.cut = function (key, size, draw, border) {
    const n = Math.ceil(size), bw = border ?? size * 0.04;
    return wk.c2d.cached(`sticker:${key}:${n}`, n, n, (g) => {
      const art = wk.c2d.offscreen(n, n);
      draw(art.ctx, n);
      for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU; g.drawImage(art.canvas, Math.cos(a) * bw, Math.sin(a) * bw); }
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.drawImage(art.canvas, Math.cos(a) * bw * 0.5, Math.sin(a) * bw * 0.5); }
      g.globalCompositeOperation = 'source-in'; g.fillStyle = P.white; g.fillRect(0, 0, n, n);
      g.globalCompositeOperation = 'source-over'; g.drawImage(art.canvas, 0, 0);
    });
  };

  /**
   * 贴一张贴纸：img 为 K.cut 的结果，画在 (x, y)，带投影。scale 缩放、rot 旋转（弧度）。
   * @param {{x:number, y:number, scale?:number, rot?:number, sx?:number, sy?:number, u:number, alpha?:number}} o sx / sy 为额外的横竖拉伸（挤压回弹）
   */
  K.place = function (ctx, img, o) {
    const sc = o.scale ?? 1;
    if (sc <= 0.001) return;
    ctx.save();
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.translate(o.x, o.y); ctx.rotate(o.rot ?? 0); ctx.scale(sc * (o.sx ?? 1), sc * (o.sy ?? 1));
    ctx.shadowColor = 'rgba(90,50,20,0.28)'; ctx.shadowBlur = 16 * o.u; ctx.shadowOffsetY = 7 * o.u;
    ctx.drawImage(img, -img.width / 2, -img.height / 2);
    ctx.restore();
  };

  /**
   * 一张"团子加一个词"的表情贴纸（两帧动图）：返回当前帧的贴纸画布。
   * @param {{id:string, size:number, face:string, arm?:string, word:string, color?:string, props?:[string, number, number, number][]}} def props 每项 [kind, x, y, r]（单位：贴纸边长，原点在贴纸中心）
   * @param {number} f 第几帧（0 或 1）
   */
  K.emote = function (def, f) {
    return K.cut(`${def.id}:${f}`, def.size, (g, n) => {
      const R = n * 0.25;
      g.save(); g.translate(n / 2, n * 0.43); K.blob(g, R, { face: def.face, arm: def.arm, f }); g.restore();
      for (const [kind, x, y, r] of def.props || []) K.prop(g, kind, n / 2 + x * n + (f ? 0.012 * n : 0), n / 2 + y * n - (f ? 0.02 * n : 0), r * n * (f ? 1.12 : 1));
      K.word(g, def.word, n / 2, n * 0.83, n * 0.15, def.color);
    });
  };

  /** 纯文字贴纸：一个词加白边。 */
  K.label = function (id, text, size, color) {
    return K.cut(`label:${id}`, size, (g, n) => K.word(g, text, n / 2, n / 2, n / (text.length + 1.2), color), size * 0.03);
  };
})();
