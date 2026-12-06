/* CRT 字符终端 · 风格积木 —— 挂在 wk.term 下。依赖 wk.c2d、wk.post（film-post）。
 * 字符终端的画面：近黑的显像管屏幕上，一格一格的绿色等宽字符；文字逐字打出、光标闪烁，
 * 图形用字符的疏密拼出来（" .:-=+*#%@"），整屏有扫描线、荧光发光与四角压暗。长度都已乘 s.u。
 */
(function () {
  'use strict';
  const C = wk.c2d;
  const T = (wk.term = {});
  const RAMP = ' .:-=+*#%@';

  /** 荧光绿（STYLE.md「2. 色彩」） */
  T.palette = { bg: '#050B07', green: '#3BFF7E', dim: '#1C8A45', amber: '#FFB547' };
  const P = T.palette;

  /** 屏幕底色（每帧第一句）。 */
  T.screen = function (ctx, s) {
    ctx.fillStyle = P.bg;
    ctx.fillRect(0, 0, s.W, s.H);
  };

  /** 字符格：返回 { cw, ch, cols, rows, x0, y0 }（按字号 size 计算，留出边距）。 */
  T.grid = function (s, size) {
    const cw = size * 0.6, ch = size * 1.25, m = 70 * s.u;
    return { cw, ch, cols: Math.floor((s.W - 2 * m) / cw), rows: Math.floor((s.H - 2 * m) / ch), x0: m, y0: m };
  };

  /**
   * 打字输出：多行文字按总字数进度逐字出现，末尾光标闪烁（按全片时间）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number,gt:number}} s
   * @param {string[]} lines
   * @param {{x:number, y:number, size:number, progress?:number, color?:string, cursor?:boolean, lead?:number}} o y 为首行顶边
   */
  T.print = function (ctx, s, lines, o) {
    const total = lines.reduce((a, l) => a + l.length + 1, 0);
    let left = Math.floor(total * wk.clamp(o.progress ?? 1));
    const lead = (o.lead ?? 1.25) * o.size;
    let cx = o.x, cy = o.y;
    ctx.save();
    ctx.font = wk.font('JetBrains Mono', Math.round(o.size), '500');
    ctx.textBaseline = 'top';
    ctx.fillStyle = o.color || P.green;
    for (let i = 0; i < lines.length && left > 0; i++) {
      const shown = lines[i].slice(0, left);
      ctx.fillText(shown, o.x, o.y + i * lead);
      cx = o.x + ctx.measureText(shown).width;
      cy = o.y + i * lead;
      left -= lines[i].length + 1;
    }
    if (o.cursor !== false && Math.floor((s.gt ?? 0) * 2.2) % 2 === 0) ctx.fillRect(cx + 2 * s.u, cy, o.size * 0.55, o.size);
    ctx.restore();
  };

  /**
   * 字符画：在矩形里按 f(nx, ny) 0..1（归一化坐标）的亮度选字符，reveal 0→1 自上而下逐行出现。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{x:number, y:number, cols:number, rows:number, size:number, f:(nx:number, ny:number)=>number, reveal?:number, color?:string}} o
   */
  T.art = function (ctx, o) {
    const cw = o.size * 0.6, ch = o.size * 1.1, showRows = Math.ceil(o.rows * wk.clamp(o.reveal ?? 1));
    ctx.save();
    ctx.font = wk.font('JetBrains Mono', Math.round(o.size), '700');
    ctx.textBaseline = 'top';
    ctx.fillStyle = o.color || P.green;
    for (let j = 0; j < showRows; j++) {
      let row = '';
      for (let i = 0; i < o.cols; i++) row += RAMP[Math.min(RAMP.length - 1, Math.max(0, Math.floor(wk.clamp(o.f((i + 0.5) / o.cols, (j + 0.5) / o.rows)) * (RAMP.length - 0.01))))];
      ctx.fillText(row, o.x, o.y + j * ch);
    }
    ctx.restore();
  };

  /**
   * 大字横幅：把文字先画在小画布上取样，再用字符拼成大字（缓存取样结果）。
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} text
   * @param {{x:number, y:number, cols:number, rows:number, size:number, char?:string, reveal?:number, color?:string}} o
   */
  T.banner = function (ctx, text, o) {
    const key = `term-banner:${text}:${o.cols}x${o.rows}`;
    const img = C.cached(key, o.cols, o.rows, (g, w, h) => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff';
      g.font = wk.font('Inter', Math.round(h * 0.95), '900');
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(text, w / 2, h / 2 + h * 0.04, w * 0.98);
    });
    const data = img.getContext('2d').getImageData(0, 0, o.cols, o.rows).data;
    T.art(ctx, { ...o, f: (nx, ny) => { const i = Math.min(o.cols - 1, Math.floor(nx * o.cols)), j = Math.min(o.rows - 1, Math.floor(ny * o.rows)); return data[(j * o.cols + i) * 4] > 128 ? 1 : 0; } });
  };

  /** 进度条：[#####.....] 47%，按 k 填充。 */
  T.bar = function (ctx, s, o) {
    const n = o.cells ?? 30, k = wk.clamp(o.k), f = Math.round(n * k);
    T.print(ctx, s, [`${o.label ?? ''}[${'#'.repeat(f)}${'.'.repeat(n - f)}] ${String(Math.round(k * 100)).padStart(3, ' ')}%`], { x: o.x, y: o.y, size: o.size, cursor: false, color: o.color });
  };

  /** 终端后期：荧光发光、扫描线、轻微闪烁与颗粒。 */
  T.finish = function (ctx, s) {
    wk.post.crt(ctx, s, { lines: 0.35, glow: 0.55, spacing: 3 });
    wk.post.flicker(ctx, s, { amount: 0.03, speed: 20 });
    wk.post.grain(ctx, s, { amount: 0.08, size: 1.2 });
  };
})();
