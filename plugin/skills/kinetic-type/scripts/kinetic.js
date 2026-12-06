/* 动态字体 · 风格积木 —— 挂在 wk.kinetic 下。依赖 wk.vg（svg-gsap）。
 * 动态字体的画面：只有字。深底上的大号粗体字，一句话拆成词、词拆成字，每个字按节拍落下、拉伸、
 * 旋转、散开；字的运动方式就是这句话的语气。颜色只有白和一种强调色。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const V = wk.vg;
  const K = (wk.kinetic = {});

  /** 色板（STYLE.md「2. 色彩」） */
  K.palette = { bg: '#121212', ink: '#F5F3EE', accent: '#FFD400', dim: '#5A5A5A' };
  const P = K.palette;

  /** 底（每帧第一句）。 */
  K.bg = function (ctx, s) { ctx.fillStyle = P.bg; ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3); };

  /**
   * 预设的逐字效果：返回 vg.chars 的 each 函数。k 为整组进度 0..1。
   * - drop：从上方落下并压扁回弹；
   * - spread：字距由紧到松、整体放大；
   * - flip：每个字绕竖轴翻过来（横向缩放）；
   * - wave：上下波浪起伏（k 作为时间相位）；
   * - scatter：从四散的位置聚拢（种子决定方向）。
   * @param {'drop'|'spread'|'flip'|'wave'|'scatter'} kind @param {number} k @param {{size:number, color?:string, accentAt?:number[]}} o
   */
  K.fx = function (kind, k, o) {
    return (i, ch, n) => {
      const color = o.accentAt && o.accentAt.includes(i) ? P.accent : o.color || P.ink;
      const ki = wk.stagger(k, i, n, 0, 1, 0.55);
      if (kind === 'drop') {
        const e = V.backOut(ki, 2.2);
        const squash = ki > 0.6 && ki < 1 ? 1 - Math.sin(((ki - 0.6) / 0.4) * Math.PI) * 0.25 : 1;
        return { dy: (1 - e) * -o.size * 1.6, scale: [1 / squash, squash], alpha: Math.min(1, ki * 4), color };
      }
      if (kind === 'flip') return { scale: [Math.cos((1 - wk.ease.cubicOut(ki)) * Math.PI / 2), 1], alpha: ki > 0 ? 1 : 0, color };
      if (kind === 'wave') return { dy: Math.sin(k * Math.PI * 2 + i * 0.7) * o.size * 0.12, color };
      if (kind === 'scatter') {
        const r = wk.rng(i * 37 + 5), e = wk.ease.cubicOut(ki);
        return { dx: (1 - e) * r.range(-1, 1) * o.size * 4, dy: (1 - e) * r.range(-1, 1) * o.size * 2.5, rot: (1 - e) * r.range(-1.5, 1.5), alpha: e, color };
      }
      return { color };
    };
  };

  /**
   * 一行动态字：vg.chars 的封装，tracking 可动画（spread 用），scale 整体缩放。
   * @param {CanvasRenderingContext2D} ctx @param {string} text
   * @param {{x:number, y:number, size:number, fx?:Function, tracking?:number, weight?:string, family?:string, scale?:number, rot?:number}} o
   */
  K.line = function (ctx, text, o) {
    ctx.save();
    ctx.translate(o.x, o.y);
    if (o.rot) ctx.rotate(o.rot);
    if (o.scale !== undefined) ctx.scale(o.scale, o.scale);
    const r = V.chars(ctx, text, { x: 0, y: o.size * 0.35, size: o.size, family: o.family || 'Noto Sans SC', weight: o.weight || '900', align: 'center', tracking: o.tracking ?? 0, each: o.fx, color: P.ink });
    ctx.restore();
    return r;
  };

  /** 节拍条：底部一条随节拍跳动的细线（视觉节拍器），pulse 0..1。 */
  K.beat = function (ctx, s, pulse) {
    const w = s.W * (0.1 + 0.2 * pulse);
    ctx.fillStyle = P.accent;
    ctx.fillRect(s.W / 2 - w / 2, s.H * 0.9, w, 4 * s.u);
  };

  /** 节拍脉冲：拍点为 1、随后衰减。 */
  K.pulse = (t, bpm, offset = 0) => { const b = 60 / bpm, q = (((t - offset) % b) + b) % b; return t < offset ? 0 : Math.exp(-q * 7); };
})();
