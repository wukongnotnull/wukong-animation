/* 示波器数学 · 风格积木 —— 挂在 wk.osc 下。依赖 wk.c2d、wk.post（film-post）。
 * 老式阴极射线示波器屏幕上的数学图形：圆角屏框、8×10 刻度网格与中心十字细刻度、
 * 荧光绿亮线的发光与余辉拖尾（按时间回溯取样，越旧越暗，是 t 的纯函数，不累积画布）、
 * 扫描线与屏幕弧面暗角；屏下旋钮与读数驱动图形连续形变。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const O = (wk.osc = {});
  const TAU = Math.PI * 2;

  /** 色板（STYLE.md「2. 色彩」） */
  O.palette = {
    bench: '#14130F', case: '#B7B19E', caseDark: '#7D7866', panel: '#2B302C', panelLine: '#4A524B',
    glass: '#05110B', grid: '#3F8F68', phosphor: '#8DFFB0', glow: '#2EE67E', amber: '#FFB347',
    label: '#D9D6C6', knob: '#1C1D1B', knobCap: '#3A3C38', metal: '#C9CBC4', lamp: '#FF6A2A',
  };
  const P = O.palette;
  const rgba = (hex, a) => wk.c2d.rgba(hex, a);

  /**
   * 版面：整台示波器在画面里的位置（机壳、屏幕、屏下旋钮排、读数条、右侧面板）。
   * 竖版时屏幕在上、旋钮排两行在下。
   * @param {{W:number,H:number,u:number,orientation?:string}} s
   * @returns {{case:number[], screen:number[], knobs:{x:number,y:number,r:number}[], readout:number[], side:number[]}} 矩形均为 [x, y, w, h]
   */
  O.layout = function (s) {
    const W = s.W, H = s.H;
    if (s.orientation === 'portrait') {
      const sw = 0.84 * W, sh = sw * 0.8, sx = 0.08 * W, sy = 0.16 * H;
      const ky = sy + sh + 0.1 * H;
      return {
        case: [0.03 * W, 0.1 * H, 0.94 * W, 0.8 * H], screen: [sx, sy, sw, sh],
        readout: [sx, sy + sh + 0.025 * H, sw, 0.04 * H],
        knobs: [0, 1, 2, 3].map((i) => ({ x: sx + sw * (0.14 + (i % 2) * 0.5), y: ky + Math.floor(i / 2) * 0.12 * H, r: 0.045 * H })),
        side: [sx, ky + 0.2 * H, sw, 0.08 * H],
      };
    }
    const sh = 0.6 * H, sw = sh * 1.25, sx = 0.4 * W - sw / 2, sy = 0.1 * H;
    return {
      case: [0.07 * W, 0.05 * H, 0.86 * W, 0.9 * H], screen: [sx, sy, sw, sh],
      readout: [sx, sy + sh + 0.025 * H, sw, 0.05 * H],
      knobs: [0, 1, 2, 3].map((i) => ({ x: sx + sw * (0.12 + i * 0.253), y: 0.86 * H, r: 0.048 * H })),
      side: [0.67 * W, 0.1 * H, 0.22 * W, 0.8 * H],
    };
  };

  /**
   * 机壳与面板（缓存）：工作台暗底、米灰色金属机壳与提手、深色面板、屏幕的黑色圆角橡胶框、
   * 右侧的输入插座、开关、指示灯底座、散热格栅与铭牌，旋钮排的刻度盘与标签。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{labels?:string[], plate?:string}} [o] labels 四个旋钮的标签；plate 铭牌文字
   */
  O.chassis = function (ctx, s, o = {}) {
    const labels = o.labels || ['频率 X', '频率 Y', '相位', '谐波'];
    const img = wk.c2d.cached(`osc-chassis:${s.W}x${s.H}:${labels.join('|')}:${o.plate || ''}`, s.W, s.H, (c) => {
      const L = O.layout(s), u = s.u, r = wk.rng(5);
      const bg = c.createRadialGradient(s.W / 2, s.H * 0.45, 0, s.W / 2, s.H * 0.45, s.W * 0.7);
      bg.addColorStop(0, '#24221C'); bg.addColorStop(1, P.bench);
      c.fillStyle = bg; c.fillRect(0, 0, s.W, s.H);
      const [cx, cy, cw, ch] = L.case;
      // 投影与机壳
      c.fillStyle = 'rgba(0,0,0,0.5)';
      c.beginPath(); c.roundRect(cx + 10 * u, cy + 16 * u, cw, ch, 28 * u); c.fill();
      const cg = c.createLinearGradient(0, cy, 0, cy + ch);
      cg.addColorStop(0, '#CFC9B5'); cg.addColorStop(0.5, P.case); cg.addColorStop(1, '#9C9683');
      c.fillStyle = cg; c.beginPath(); c.roundRect(cx, cy, cw, ch, 28 * u); c.fill();
      for (let i = 0; i < 1800; i++) { c.fillStyle = rgba(r() < 0.5 ? '#FFFFFF' : '#3A372E', r.range(0.03, 0.08)); c.fillRect(cx + r() * cw, cy + r() * ch, 2 * u, 2 * u); }
      // 面板
      const m = 26 * u;
      c.fillStyle = P.panel; c.beginPath(); c.roundRect(cx + m, cy + m, cw - 2 * m, ch - 2 * m, 16 * u); c.fill();
      c.strokeStyle = rgba('#000000', 0.5); c.lineWidth = 3 * u; c.stroke();
      c.strokeStyle = rgba('#FFFFFF', 0.08); c.lineWidth = 1.5 * u;
      c.beginPath(); c.roundRect(cx + m + 3 * u, cy + m + 3 * u, cw - 2 * m - 6 * u, ch - 2 * m - 6 * u, 14 * u); c.stroke();
      // 机壳四角螺钉
      for (const [x, y] of [[cx + 13 * u, cy + 13 * u], [cx + cw - 13 * u, cy + 13 * u], [cx + 13 * u, cy + ch - 13 * u], [cx + cw - 13 * u, cy + ch - 13 * u]]) O.screw(c, x, y, 7 * u, r() * TAU);
      // 屏幕橡胶框（圆角）
      const [sx, sy, sw, sh] = L.screen, b = 22 * u;
      c.fillStyle = '#0B0C0B'; c.beginPath(); c.roundRect(sx - b, sy - b, sw + 2 * b, sh + 2 * b, 36 * u); c.fill();
      c.strokeStyle = rgba('#FFFFFF', 0.12); c.lineWidth = 2 * u; c.stroke();
      c.fillStyle = '#000'; c.beginPath(); c.roundRect(sx - 4 * u, sy - 4 * u, sw + 8 * u, sh + 8 * u, 26 * u); c.fill();
      // 读数条底槽
      const [rx, ry, rw, rh] = L.readout;
      c.fillStyle = '#0A0D0B'; c.beginPath(); c.roundRect(rx, ry, rw, rh, 8 * u); c.fill();
      c.strokeStyle = rgba('#FFFFFF', 0.1); c.lineWidth = 1.5 * u; c.stroke();
      // 旋钮刻度盘与标签
      c.font = wk.font('Noto Sans SC', Math.round(17 * u), '500');
      c.textAlign = 'center'; c.textBaseline = 'middle';
      L.knobs.forEach((k, i) => {
        c.strokeStyle = rgba(P.label, 0.7);
        for (let j = 0; j <= 10; j++) {
          const a = -Math.PI * 1.25 + (j / 10) * Math.PI * 1.5;
          c.lineWidth = (j % 5 ? 1.2 : 2.2) * u;
          c.beginPath(); c.moveTo(k.x + Math.cos(a) * k.r * 1.18, k.y + Math.sin(a) * k.r * 1.18); c.lineTo(k.x + Math.cos(a) * k.r * (j % 5 ? 1.3 : 1.36), k.y + Math.sin(a) * k.r * (j % 5 ? 1.3 : 1.36)); c.stroke();
        }
        c.fillStyle = P.label;
        c.fillText(labels[i] || '', k.x + k.r * 2.05, k.y - k.r * 0.35);
      });
      // 右侧面板：铭牌、电源开关与指示灯底座、两个输入插座、格栅
      if (s.orientation !== 'portrait') {
        const [px, py, pw, ph] = L.side;
        c.fillStyle = P.label;
        c.textAlign = 'left';
        c.font = wk.font('JetBrains Mono', Math.round(26 * u), '700');
        c.fillText(o.plate || 'XY-2', px, py + 0.04 * s.H);
        c.font = wk.font('Noto Sans SC', Math.round(16 * u));
        c.fillStyle = rgba(P.label, 0.7);
        c.fillText('双踪示波器 · 示意', px, py + 0.085 * s.H);
        c.strokeStyle = rgba(P.label, 0.35); c.lineWidth = 1.5 * u;
        c.beginPath(); c.moveTo(px, py + 0.11 * s.H); c.lineTo(px + pw, py + 0.11 * s.H); c.stroke();
        // 电源
        c.fillStyle = P.label; c.font = wk.font('Noto Sans SC', Math.round(16 * u));
        c.fillText('电源', px, py + 0.17 * s.H);
        c.fillStyle = '#111'; c.beginPath(); c.roundRect(px + pw * 0.45, py + 0.145 * s.H, 54 * u, 34 * u, 6 * u); c.fill();
        c.fillStyle = '#D8D4C4'; c.fillRect(px + pw * 0.45 + 30 * u, py + 0.15 * s.H, 20 * u, 24 * u);
        c.fillStyle = '#220C04'; c.beginPath(); c.arc(px + pw * 0.85, py + 0.165 * s.H, 12 * u, 0, TAU); c.fill();
        // 插座
        ['CH1 · X', 'CH2 · Y'].forEach((t, i) => {
          const jx = px + pw * (0.22 + i * 0.5), jy = py + 0.32 * s.H;
          c.fillStyle = P.label; c.textAlign = 'center'; c.font = wk.font('JetBrains Mono', Math.round(16 * u), '600');
          c.fillText(t, jx, jy - 54 * u);
          O.jack(c, jx, jy, 30 * u);
        });
        // 小拨杆开关一排
        ['交流', '直流', '接地'].forEach((t, i) => {
          const x = px + pw * (0.15 + i * 0.35), y = py + 0.47 * s.H;
          c.fillStyle = '#111'; c.beginPath(); c.arc(x, y, 14 * u, 0, TAU); c.fill();
          c.fillStyle = P.metal; c.beginPath(); c.arc(x, y, 6 * u, 0, TAU); c.fill();
          c.strokeStyle = P.metal; c.lineWidth = 5 * u; c.lineCap = 'round';
          c.beginPath(); c.moveTo(x, y); c.lineTo(x + (i === 0 ? -1 : 1) * 6 * u, y - 18 * u); c.stroke();
          c.fillStyle = rgba(P.label, 0.8); c.font = wk.font('Noto Sans SC', Math.round(14 * u));
          c.fillText(t, x, y + 32 * u);
        });
        // 散热格栅
        c.fillStyle = '#151816';
        for (let i = 0; i < 9; i++) { c.beginPath(); c.roundRect(px + 4 * u, py + 0.58 * s.H + i * 0.022 * s.H, pw - 8 * u, 0.01 * s.H, 4 * u); c.fill(); }
      }
    });
    ctx.drawImage(img, 0, 0);
  };

  /** 螺钉：金属圆头与一字槽。 */
  O.screw = function (ctx, x, y, r, a) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    g.addColorStop(0, '#EDEDE6'); g.addColorStop(1, '#6E6F68');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#3A3B36'; ctx.lineWidth = r * 0.25;
    ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * r * 0.7, y - Math.sin(a) * r * 0.7); ctx.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); ctx.stroke();
  };

  /** 输入插座：银色卡口环与中心针。 */
  O.jack = function (ctx, x, y, r) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    g.addColorStop(0, '#F2F2EC'); g.addColorStop(1, '#7A7B74');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
    ctx.fillStyle = '#1A1A18'; ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, TAU); ctx.fill();
    ctx.fillStyle = '#C9B37A'; ctx.beginPath(); ctx.arc(x, y, r * 0.16, 0, TAU); ctx.fill();
    ctx.fillStyle = '#9A9B94';
    for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(x + k * r * 0.95, y, r * 0.14, 0, TAU); ctx.fill(); }
  };

  /**
   * 旋钮：带滚花边的黑色旋钮、银色顶盖与白色指示线；angle 为 0..1（对应刻度盘 -225°..+45°）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, r:number, value:number}} o
   */
  O.knob = function (ctx, o) {
    const { x, y, r } = o, a = -Math.PI * 1.25 + wk.clamp(o.value) * Math.PI * 1.5;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath(); ctx.arc(x + r * 0.08, y + r * 0.14, r * 1.02, 0, TAU); ctx.fill();
    ctx.fillStyle = P.knob;
    ctx.beginPath();
    for (let i = 0; i <= 48; i++) { const t = a + (i / 48) * TAU, rr = r * (i % 2 ? 0.94 : 1); ctx.lineTo(x + Math.cos(t) * rr, y + Math.sin(t) * rr); }
    ctx.fill();
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, 0, x, y, r * 0.78);
    g.addColorStop(0, '#9A9C95'); g.addColorStop(0.5, P.knobCap); g.addColorStop(1, '#202120');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 0.74, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#F2EFE2'; ctx.lineWidth = r * 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * 0.25, y + Math.sin(a) * r * 0.25); ctx.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9); ctx.stroke();
    ctx.restore();
  };

  /**
   * 读数条：深色窗里的荧光数字，几段读数横向等分排开。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {string[]} items
   * @param {{color?:string}} [o]
   */
  O.readout = function (ctx, s, items, o = {}) {
    const [x, y, w, h] = O.layout(s).readout;
    ctx.save();
    ctx.font = wk.font('JetBrains Mono', Math.round(h * 0.5), '600');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    items.forEach((t, i) => {
      const cx = x + (w * (i + 0.5)) / items.length;
      ctx.shadowColor = o.color || P.glow; ctx.shadowBlur = 10 * s.u;
      ctx.fillStyle = o.color || P.phosphor;
      ctx.fillText(t, cx, y + h / 2);
    });
    ctx.restore();
  };

  /** 指示灯：通电时的橙红辉光。 */
  O.lamp = function (ctx, s, on = 1) {
    if (s.orientation === 'portrait') return;
    const [px, py, pw] = O.layout(s).side, x = px + pw * 0.85, y = py + 0.165 * s.H, u = s.u;
    ctx.save();
    const g = ctx.createRadialGradient(x, y, 0, x, y, 40 * u);
    g.addColorStop(0, rgba(P.lamp, 0.9 * on)); g.addColorStop(0.25, rgba(P.lamp, 0.5 * on)); g.addColorStop(1, rgba(P.lamp, 0));
    ctx.fillStyle = g; ctx.fillRect(x - 40 * u, y - 40 * u, 80 * u, 80 * u);
    ctx.fillStyle = rgba('#FFD2A0', on); ctx.beginPath(); ctx.arc(x, y, 7 * u, 0, TAU); ctx.fill();
    ctx.restore();
  };

  /**
   * 屏幕：深绿黑的玻璃、弧面上的柔和反光、8×10 刻度网格与中心十字细刻度（矢量，放大后仍清晰）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{label?:string[]}} [o] label 屏内左上 / 右上角的小字读数（荧光色）
   */
  O.screen = function (ctx, s, o = {}) {
    const [x, y, w, h] = O.layout(s).screen, u = s.u, d = w / 10;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 24 * u); ctx.clip();
    const g = ctx.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, w * 0.65);
    g.addColorStop(0, '#0A1F15'); g.addColorStop(1, P.glass);
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = rgba(P.grid, 0.42);
    ctx.lineWidth = 1.4 * u;
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) { ctx.moveTo(x + i * d, y); ctx.lineTo(x + i * d, y + h); }
    for (let j = 0; j <= 8; j++) { ctx.moveTo(x, y + j * d); ctx.lineTo(x + w, y + j * d); }
    ctx.stroke();
    ctx.strokeStyle = rgba(P.grid, 0.6);
    ctx.lineWidth = 1.2 * u;
    ctx.beginPath();
    const cx = x + w / 2, cy = y + h / 2;
    for (let i = 0; i <= 50; i++) { const tx = x + i * d / 5, l = i % 5 ? 7 * u : 12 * u; ctx.moveTo(tx, cy - l); ctx.lineTo(tx, cy + l); }
    for (let j = 0; j <= 40; j++) { const ty = y + j * d / 5, l = j % 5 ? 7 * u : 12 * u; ctx.moveTo(cx - l, ty); ctx.lineTo(cx + l, ty); }
    ctx.stroke();
    if (o.label) {
      ctx.font = wk.font('JetBrains Mono', Math.round(20 * u), '500');
      ctx.fillStyle = rgba(P.phosphor, 0.7); ctx.textBaseline = 'top';
      ctx.textAlign = 'left'; ctx.fillText(o.label[0] || '', x + 0.25 * d, y + 0.2 * d);
      ctx.textAlign = 'right'; ctx.fillText(o.label[1] || '', x + w - 0.25 * d, y + 0.2 * d);
    }
    ctx.restore();
  };

  /**
   * 亮线与余辉：沿时间回溯取样光点轨迹 fn(τ)（单位：格，横 -5..5、纵 -4..4），
   * 越早的点越暗：亮度 = floor + (1 - floor)·exp(-age/decay)。分档成若干路径，每档画三遍（宽光晕、中光晕、亮芯）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{fn:(tau:number)=>number[]|null, t:number, span:number, decay?:number, floor?:number, steps?:number, gain?:number, width?:number, color?:string, dot?:boolean}} o
   *   span 回溯多少秒；floor 整段轨迹的最低亮度（高速扫描时的稳定图形）；gain 整体亮度；fn 返回 null 表示光点熄灭（回扫）
   */
  O.trace = function (ctx, s, o) {
    const [x, y, w, h] = O.layout(s).screen, d = w / 10, cx = x + w / 2, cy = y + h / 2, u = s.u;
    const N = o.steps ?? 900, span = o.span, decay = o.decay ?? span / 3, floor = o.floor ?? 0, gain = o.gain ?? 1;
    if (gain <= 0) return;
    const BINS = 10, bins = Array.from({ length: BINS }, () => []);
    let prev = null;
    for (let i = 0; i <= N; i++) {
      const age = span * (1 - i / N), p = o.fn(o.t - age);
      const q = p ? [cx + p[0] * d, cy - p[1] * d] : null;
      if (prev && q && Math.hypot(q[0] - prev[0], q[1] - prev[1]) < w * 0.5) {
        const b = (floor + (1 - floor) * Math.exp(-age / decay)) * gain;
        bins[Math.min(BINS - 1, Math.floor(b * BINS))].push(prev[0], prev[1], q[0], q[1]);
      }
      prev = q;
    }
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 24 * u); ctx.clip();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const col = o.color || P.phosphor, glow = o.color ? o.color : P.glow, lw = (o.width ?? 2.4) * u;
    for (const [width, alpha, c] of [[lw * 6, 0.07, glow], [lw * 2.6, 0.22, glow], [lw, 0.9, col]]) {
      ctx.lineWidth = width; ctx.strokeStyle = c;
      bins.forEach((seg, k) => {
        if (!seg.length) return;
        ctx.globalAlpha = alpha * ((k + 0.5) / BINS);
        ctx.beginPath();
        for (let j = 0; j < seg.length; j += 4) { ctx.moveTo(seg[j], seg[j + 1]); ctx.lineTo(seg[j + 2], seg[j + 3]); }
        ctx.stroke();
      });
    }
    if (o.dot !== false) {
      const p = o.fn(o.t);
      if (p) {
        const px = cx + p[0] * d, py = cy - p[1] * d;
        const g = ctx.createRadialGradient(px, py, 0, px, py, lw * 7);
        g.addColorStop(0, rgba('#F2FFF6', 0.95 * gain)); g.addColorStop(0.3, rgba(glow, 0.45 * gain)); g.addColorStop(1, rgba(glow, 0));
        ctx.globalAlpha = 1; ctx.fillStyle = g;
        ctx.fillRect(px - lw * 7, py - lw * 7, lw * 14, lw * 14);
      }
    }
    ctx.restore();
  };

  /**
   * 屏内荧光字：用亮线同色写一行字（片名、标注），带发光。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {string} text
   * @param {{x:number, y:number, size:number, alpha?:number, family?:string}} o x、y 为屏幕格坐标（中心为 0）
   */
  O.glyphs = function (ctx, s, text, o) {
    const a = wk.clamp(o.alpha ?? 1);
    if (a <= 0) return;
    const [x, y, w, h] = O.layout(s).screen, d = w / 10;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.font = wk.font(o.family || 'Noto Sans SC', Math.round(o.size), '300');
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = P.glow; ctx.shadowBlur = 18 * s.u;
    ctx.fillStyle = rgba(P.phosphor, 0.85 * a);
    ctx.fillText(text, x + w / 2 + o.x * d, y + h / 2 - o.y * d);
    ctx.restore();
  };

  /**
   * 镜头取景：以 (cx, cy) 为中心放大 zoom 倍画 draw（场景按画面坐标写）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number}} s
   * @param {{cx:number, cy:number, zoom:number}} v
   * @param {() => void} draw
   */
  O.camera = function (ctx, s, v, draw) {
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
    draw();
    ctx.restore();
  };

  /** 两个取景之间插值（缩放按对数插值，推拉速度均匀）。 */
  O.blend = function (a, b, k) {
    return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
  };

  /**
   * 示波器后期：屏幕区域的扫描线与弧面暗角（随取景缩放）、整体荧光发光、极轻的颗粒、四角压暗。每帧最后调用。
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} s
   * @param {{cx:number, cy:number, zoom:number}} [v] 当前取景（扫描线与暗角跟着屏幕走）
   */
  O.finish = function (ctx, s, v = { cx: s.W / 2, cy: s.H / 2, zoom: 1 }) {
    const [x, y, w, h] = O.layout(s).screen, u = s.u;
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 24 * u); ctx.clip();
    const sp = 4 * u;
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    for (let yy = y; yy < y + h; yy += sp) ctx.fillRect(x, yy, w, sp * 0.45);
    const g = ctx.createRadialGradient(x + w / 2, y + h / 2, h * 0.35, x + w / 2, y + h / 2, w * 0.68);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    // 玻璃弧面的反光：左上一道柔和的亮斑
    const rg = ctx.createRadialGradient(x + w * 0.28, y + h * 0.2, 0, x + w * 0.28, y + h * 0.2, w * 0.35);
    rg.addColorStop(0, 'rgba(220,255,235,0.07)'); rg.addColorStop(1, 'rgba(220,255,235,0)');
    ctx.fillStyle = rg; ctx.fillRect(x, y, w, h);
    ctx.restore();
    wk.post.crt(ctx, s, { lines: 0, glow: 0.22 });
    wk.post.grain(ctx, s, { amount: 0.06, size: 1.4 });
  };
})();
