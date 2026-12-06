/* 流水线图解 · 风格积木 —— 挂在 wk.factory 下。依赖 wk.c2d、wk.line（lineart）。
 * 流水线图的画面：一条从左到右的传送带，上面的东西匀速经过一个个工位，每经过一个工位就变一个样子；
 * 侧视、线稿、少量色块，工位有编号与名称。东西的位置与形态都是时间的纯函数。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const L = wk.line;
  const F = (wk.factory = {});
  const TAU = Math.PI * 2;

  /** 底色、线与工位色（STYLE.md「2. 色彩」） */
  F.palette = { bg: '#F2F0EB', floor: '#E2DED5', ink: '#23262B', belt: '#4A4F57', metal: '#C9CDD3', c1: '#5B8DEF', c2: '#F2A541', c3: '#E35D4F', c4: '#3FA77A', dough: '#F3DFB8', crust: '#C8823F', paper: '#FFFFFF' };
  const P = F.palette;

  /** 背景（缓存）：浅底 + 下方地面带。每帧第一句。 */
  F.bg = function (ctx, s) {
    const img = wk.c2d.cached(`fac-bg:${s.W}x${s.H}`, s.W, s.H, (g, w, h) => {
      g.fillStyle = P.bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = P.floor;
      g.fillRect(0, h * 0.78, w, h * 0.22);
      g.strokeStyle = P.ink;
      g.lineWidth = 2 * s.u;
      g.beginPath(); g.moveTo(0, h * 0.78); g.lineTo(w, h * 0.78); g.stroke();
    });
    ctx.drawImage(img, 0, 0);
  };

  /**
   * 传送带：上下两条带面、两端滚筒、带面上的纹随 offset 移动、下方支腿。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x0:number, x1:number, y:number, offset:number, draw?:number, u:number}} o y 为带面上沿
   */
  F.belt = function (ctx, o) {
    const d = wk.clamp(o.draw ?? 1);
    if (d <= 0) return;
    const u = o.u, r = 18 * u, h = 2 * r;
    const xe = wk.lerp(o.x0, o.x1, d);
    ctx.save();
    ctx.fillStyle = P.belt;
    ctx.beginPath();
    ctx.roundRect(o.x0 - r, o.y, xe - o.x0 + 2 * r, h, r);
    ctx.fill();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2 * u;
    ctx.stroke();
    // 带面纹
    ctx.beginPath();
    ctx.rect(o.x0, o.y, xe - o.x0, h);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 3 * u;
    const pitch = 30 * u, off = ((o.offset % pitch) + pitch) % pitch;
    for (let x = o.x0 - pitch + off; x < xe + pitch; x += pitch) { ctx.beginPath(); ctx.moveTo(x, o.y + 3 * u); ctx.lineTo(x - 8 * u, o.y + h - 3 * u); ctx.stroke(); }
    ctx.restore();
    // 滚筒与支腿
    for (const x of [o.x0, xe]) {
      ctx.save();
      ctx.fillStyle = P.metal;
      ctx.strokeStyle = P.ink;
      ctx.lineWidth = 2 * u;
      ctx.beginPath(); ctx.arc(x, o.y + r, r * 0.7, 0, TAU); ctx.fill(); ctx.stroke();
      const a = o.offset / (r * 0.7);
      ctx.beginPath(); ctx.moveTo(x, o.y + r); ctx.lineTo(x + Math.cos(a) * r * 0.6, o.y + r + Math.sin(a) * r * 0.6); ctx.stroke();
      ctx.restore();
    }
    for (let x = o.x0 + 60 * u; x < xe - 30 * u; x += 220 * u) L.path(ctx, [[x, o.y + h], [x, o.y + h + 80 * u]], { color: P.ink, width: 6 * u, cap: 'butt' });
  };

  /**
   * 工位：一台立在带上方的机器（方箱 + 顶部指示灯 + 下伸的工作头），上方编号牌与名称；active 时工作头下压、灯亮。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, w:number, h:number, num:number, name:string, color:string, active?:number, draw?:number, kind?:'press'|'oven'|'wrap', u:number}} o (x, y) 为机器底边中点（带面上方）
   */
  F.station = function (ctx, o) {
    const d = wk.clamp(o.draw ?? 1);
    if (d <= 0) return;
    const u = o.u, a = wk.clamp(o.active ?? 0);
    const x0 = o.x - o.w / 2, y0 = o.y - o.h;
    ctx.save();
    ctx.globalAlpha *= wk.seg(d, 0.3, 1);
    ctx.fillStyle = o.color;
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2.2 * u;
    if (o.kind === 'oven') {
      ctx.beginPath(); ctx.roundRect(x0, y0, o.w, o.h + 40 * u, 10 * u); ctx.fill(); ctx.stroke();
      // 炉口与火光
      ctx.fillStyle = `rgba(255,170,60,${0.35 + 0.5 * a})`;
      ctx.fillRect(x0 + 20 * u, o.y - 10 * u, o.w - 40 * u, 50 * u);
      ctx.strokeRect(x0 + 20 * u, o.y - 10 * u, o.w - 40 * u, 50 * u);
      ctx.fillStyle = P.paper;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x0 + o.w * (0.3 + i * 0.2), y0 + 40 * u, 10 * u, 0, TAU); ctx.fill(); ctx.stroke(); }
    } else {
      ctx.beginPath(); ctx.roundRect(x0, y0, o.w, o.h * 0.6, 10 * u); ctx.fill(); ctx.stroke();
      const headY = y0 + o.h * 0.6 + (o.h * 0.25) * a;
      ctx.fillStyle = P.metal;
      ctx.fillRect(o.x - 6 * u, y0 + o.h * 0.6, 12 * u, headY - (y0 + o.h * 0.6));
      ctx.strokeRect(o.x - 6 * u, y0 + o.h * 0.6, 12 * u, headY - (y0 + o.h * 0.6));
      ctx.beginPath(); ctx.roundRect(o.x - o.w * 0.3, headY, o.w * 0.6, 22 * u, 4 * u); ctx.fill(); ctx.stroke();
    }
    // 指示灯
    ctx.fillStyle = a > 0.5 ? '#FFE066' : '#8A8F98';
    ctx.beginPath(); ctx.arc(x0 + o.w - 18 * u, y0 + 18 * u, 8 * u, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.restore();
    // 编号牌与名称
    const k = wk.seg(d, 0.5, 1);
    if (k > 0) {
      ctx.save();
      ctx.globalAlpha *= k;
      ctx.fillStyle = P.ink;
      ctx.beginPath(); ctx.arc(o.x - 50 * u, y0 - 46 * u, 22 * u, 0, TAU); ctx.fill();
      ctx.restore();
      L.label(ctx, String(o.num), { x: o.x - 50 * u, y: y0 - 45 * u, size: 24 * u, color: '#FFFFFF', family: 'Inter', weight: '800', align: 'center', progress: k });
      L.label(ctx, o.name, { x: o.x - 18 * u, y: y0 - 46 * u, size: 30 * u, color: P.ink, family: 'Noto Sans SC', weight: '700', progress: k });
    }
  };

  /**
   * 带上的东西（面包的五种形态）：0 面团、1 压平、2 成型、3 烤好、4 装袋。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, stage:number, size:number, u:number}} o (x, y) 为底边中点
   */
  F.item = function (ctx, o) {
    const S = o.size, u = o.u;
    ctx.save();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 2 * u;
    if (o.stage <= 1) {
      ctx.fillStyle = P.dough;
      const flat = o.stage === 1;
      ctx.beginPath(); ctx.ellipse(o.x, o.y - S * (flat ? 0.18 : 0.35), S * (flat ? 0.8 : 0.55), S * (flat ? 0.18 : 0.35), 0, 0, TAU); ctx.fill(); ctx.stroke();
    } else if (o.stage <= 3) {
      ctx.fillStyle = o.stage === 2 ? P.dough : P.crust;
      ctx.beginPath();
      ctx.moveTo(o.x - S * 0.8, o.y);
      ctx.bezierCurveTo(o.x - S * 0.85, o.y - S * 0.9, o.x + S * 0.85, o.y - S * 0.9, o.x + S * 0.8, o.y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      for (const dx of [-0.35, 0, 0.35]) { ctx.beginPath(); ctx.moveTo(o.x + (dx - 0.12) * S, o.y - S * 0.45); ctx.lineTo(o.x + (dx + 0.12) * S, o.y - S * 0.62); ctx.stroke(); }
    } else {
      ctx.fillStyle = P.paper;
      ctx.beginPath(); ctx.roundRect(o.x - S * 0.85, o.y - S * 1.0, S * 1.7, S * 1.0, 6 * u); ctx.fill(); ctx.stroke();
      ctx.fillStyle = P.c4;
      ctx.fillRect(o.x - S * 0.85, o.y - S * 0.62, S * 1.7, S * 0.24);
      ctx.strokeRect(o.x - S * 0.85, o.y - S * 0.62, S * 1.7, S * 0.24);
    }
    ctx.restore();
  };

  /**
   * 流动的东西：第 i 个东西在全片时间 gt 的位置（从 x0 出发以 speed 前进，间隔 spacing），以及按越过的工位数算出的形态。
   * @param {{x0:number, x1:number, speed:number, spacing:number, gt:number, stations:number[], count:number}} o stations 为各工位中心 x
   * @returns {{x:number, stage:number}[]}
   */
  F.flow = function (o) {
    const out = [];
    for (let i = 0; i < o.count; i++) {
      const x = o.x0 + o.speed * o.gt - i * o.spacing;
      if (x < o.x0 - 1 || x > o.x1) continue;
      out.push({ x, stage: o.stations.filter((sx) => x > sx).length });
    }
    return out;
  };

  /** 计数牌：右上角"已完成 N"。 */
  F.counter = function (ctx, text, n, o) {
    const pr = wk.clamp(o.progress ?? 1);
    if (pr <= 0) return;
    L.label(ctx, text, { x: o.x, y: o.y, size: 28 * o.u, color: '#6B7280', family: 'Noto Sans SC', progress: pr });
    L.label(ctx, String(n), { x: o.x, y: o.y + 60 * o.u, size: 72 * o.u, color: P.ink, family: 'Inter', weight: '800', progress: pr });
  };

  /** 标题。 */
  F.title = (ctx, text, o) => L.label(ctx, text, { color: P.ink, family: 'Noto Sans SC', weight: '800', ...o });
})();
