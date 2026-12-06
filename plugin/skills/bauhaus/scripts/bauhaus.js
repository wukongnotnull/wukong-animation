/* 包豪斯几何 · 风格积木 —— 挂在 wk.bauhaus 下。依赖 wk.vg（svg-gsap）。
 * 包豪斯的画面：米色底上，红黄蓝三原色加黑的基本几何形（圆、方、三角、半圆、四分之一圆、粗条），
 * 像积木一样落下、旋转、组合，最后拼成一个有秩序的构图；字是几何无衬线体。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const V = wk.vg;
  const B = (wk.bauhaus = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  B.palette = { paper: '#EFE7D6', red: '#D7261E', yellow: '#F2B705', blue: '#1D4E9E', black: '#1A1A1A', white: '#FAF6EC' };
  const P = B.palette;

  /** 纸面（每帧第一句）。 */
  B.paper = function (ctx, s) { ctx.fillStyle = P.paper; ctx.fillRect(-s.W, -s.H, s.W * 3, s.H * 3); };

  /**
   * 一个几何形：kind 为 'circle' | 'square' | 'triangle' | 'half' | 'quarter' | 'bar' | 'ring'，
   * 以 (x, y) 为中心、size 为外接尺寸，rot 旋转，scale 缩放。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{kind:string, x:number, y:number, size:number, color:string, rot?:number, scale?:number, alpha?:number, w?:number}} o w 为 bar 的长宽比
   */
  B.shape = function (ctx, o) {
    const r = o.size / 2, sc = o.scale ?? 1;
    if (sc <= 0) return;
    ctx.save();
    ctx.globalAlpha *= o.alpha ?? 1;
    ctx.translate(o.x, o.y);
    ctx.rotate(o.rot ?? 0);
    ctx.scale(sc, sc);
    ctx.fillStyle = o.color;
    ctx.beginPath();
    switch (o.kind) {
      case 'circle': ctx.arc(0, 0, r, 0, TAU); break;
      case 'square': ctx.rect(-r, -r, 2 * r, 2 * r); break;
      case 'triangle': ctx.moveTo(0, -r); ctx.lineTo(r * 1.0, r * 0.75); ctx.lineTo(-r * 1.0, r * 0.75); ctx.closePath(); break;
      case 'half': ctx.arc(0, r * 0.5, r, Math.PI, 0); ctx.closePath(); break;
      case 'quarter': ctx.moveTo(-r, r); ctx.arc(-r, r, 2 * r, -Math.PI / 2, 0); ctx.closePath(); break;
      case 'bar': { const w = o.w ?? 5; ctx.rect(-r * w, -r * 0.5, 2 * r * w, r); break; }
      case 'ring': ctx.arc(0, 0, r, 0, TAU); ctx.arc(0, 0, r * 0.55, 0, TAU, true); break;
    }
    ctx.fill('evenodd');
    ctx.restore();
  };

  /**
   * 构图过渡：pieces 为形的列表，每个形有若干个"姿态"（{x, y, rot, scale}），
   * keys 为 [[时间, 姿态序号, 缓动], …]；返回 t 时刻每个形的当前参数并画出。每个形可有 delay 错开。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{kind:string, size:number, color:string, w?:number, poses:object[], delay?:number}[]} pieces
   * @param {Array<[number, number, string?]>} keys
   * @param {number} t
   */
  B.compose = function (ctx, pieces, keys, t) {
    pieces.forEach((p) => {
      const tt = t - (p.delay ?? 0);
      const track = (f) => V.track(keys.map(([kt, pi, e]) => [kt, p.poses[pi][f] ?? p.poses[0][f] ?? (f === 'scale' ? 1 : 0), e]), tt);
      B.shape(ctx, { kind: p.kind, size: p.size, color: p.color, w: p.w, x: track('x'), y: track('y'), rot: track('rot'), scale: track('scale') });
    });
  };

  /** 几何无衬线标题（Inter 特粗，可加宽字距），整行升起。 */
  B.title = (ctx, text, o) => V.line(ctx, text, { family: o.family || 'Inter', weight: '900', color: o.color || P.black, ...o });
})();
