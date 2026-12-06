/* 复古街机 CRT · 风格积木 —— 挂在 wk.arcade 下。依赖 wk.px（pixel）、wk.post（film-post）。
 * 街机的画面：黑色太空背景上的高饱和像素精灵、编队移动的敌机、子弹与爆炸、顶部分数、
 * 待机画面的 INSERT COIN 与排行榜；整屏透过显像管：扫描线、荧光发光、暗角。坐标单位为像素格。
 */
(function () {
  'use strict';
  const X = wk.px;
  const A = (wk.arcade = {});

  /** 调色板（STYLE.md「2. 色彩」） */
  A.palette = { black: '#000000', white: '#FFFFFF', red: '#FF2A3D', yellow: '#FFE135', cyan: '#2EE6F0', magenta: '#FF3BD4', green: '#3CFF5A', blue: '#3B6BFF', orange: '#FF8A1E', gray: '#8A8A9A' };
  const P = A.palette;
  A.W = 320; A.H = 180;

  /** 星空：三层不同速度向下滚动的星点（t 为全片时间）。 */
  A.stars = function (g, t) {
    const r = wk.rng(9);
    for (let i = 0; i < 90; i++) {
      const layer = i % 3, x = Math.floor(r() * A.W), y0 = r() * A.H, sp = [8, 18, 34][layer];
      const y = Math.floor((y0 + t * sp) % A.H);
      X.rect(g, x, y, 1, 1, [P.gray, P.blue, P.white][layer]);
    }
  };

  const SHIP = ['.....w.....', '.....w.....', '....www....', '....wcw....', '.r..www..r.', '.r.wwwww.r.', 'rwwwwwwwwwr', 'rww.www.wwr', 'rw...w...wr'];
  /** 玩家战机（11×9）。 */
  A.ship = (g, x, y) => X.sprite(g, SHIP, { w: P.white, c: P.cyan, r: P.red }, Math.round(x) - 5, Math.round(y));

  // 原创的"水母无人机"：圆顶、两只眼、下垂的触须（两帧摆动）
  const BUG = [['....mmm....', '..mmmmmmm..', '.mmmmmmmmm.', 'mmwwmmmwwmm', 'mmwkmmmwkmm', '.mmmmmmmmm.', '.m.m.m.m.m.', 'm..m...m..m'], ['....mmm....', '..mmmmmmm..', '.mmmmmmmmm.', 'mmwwmmmwwmm', 'mmkwmmmkwmm', '.mmmmmmmmm.', '..m.m.m.m..', '.m..m.m..m.']];
  /** 敌机（11×8，两帧扇翅）：color 决定颜色。 */
  A.bug = (g, x, y, t, color) => X.sprite(g, X.frame(BUG, t, 3), { m: color, w: P.white, k: P.black }, Math.round(x) - 5, Math.round(y));

  /**
   * 敌机编队：rows×cols，整体左右摆动、上下呼吸；dead(i, j) 为 true 的不画。返回每架的位置表。
   * @param {CanvasRenderingContext2D} g
   * @param {{t:number, rows?:number, cols?:number, dead?:(i:number,j:number)=>boolean, y?:number}} o
   */
  A.formation = function (g, o) {
    const rows = o.rows ?? 4, cols = o.cols ?? 8, colors = [P.yellow, P.magenta, P.cyan, P.green];
    const dx = Math.round(Math.sin(o.t * 0.9) * 24), dy = Math.round(Math.sin(o.t * 1.7) * 2);
    const pos = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const x = 160 - (cols - 1) * 9 + i * 18 + dx, y = (o.y ?? 30) + j * 14 + dy;
      pos.push({ i, j, x, y });
      if (o.dead && o.dead(i, j)) continue;
      A.bug(g, x, y, o.t + i * 0.13, colors[j % colors.length]);
    }
    return pos;
  };

  /** 子弹：从 (x, y0) 向上，在 k（0..1）时刻的位置画一道 1×4 的光。 */
  A.bullet = function (g, x, y0, y1, k, color = P.yellow) {
    if (k <= 0 || k >= 1) return;
    X.rect(g, Math.round(x), Math.round(wk.lerp(y0, y1, k)), 1, 4, color);
  };

  /** 爆炸：k 0..1，像素碎片向外飞散、颜色由白到黄到红。 */
  A.boom = function (g, x, y, k, size = 10) {
    if (k <= 0 || k >= 1) return;
    const r = wk.rng(Math.round(x * 7 + y)), c = k < 0.25 ? P.white : k < 0.6 ? P.yellow : P.red;
    for (let i = 0; i < 14; i++) {
      const a = r() * Math.PI * 2, d = size * wk.ease.cubicOut(k) * r.range(0.4, 1);
      const s = k < 0.5 ? 2 : 1;
      X.rect(g, Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), s, s, c);
    }
    if (k < 0.3) X.disc(g, x, y, 3 * (1 - k / 0.3) + 1, P.white);
  };

  /** 顶部分数栏：1UP 分数、HIGH SCORE。 */
  A.hud = function (g, score, hi, t) {
    if (Math.floor(t * 2) % 2 === 0) X.text(g, '1UP', 12, 4, { color: P.red });
    X.text(g, String(score).padStart(6, '0'), 12, 13, { color: P.white });
    X.text(g, 'HIGH SCORE', 160, 4, { color: P.red, align: 'center' });
    X.text(g, String(hi).padStart(6, '0'), 160, 13, { color: P.white, align: 'center' });
  };

  /** 底部剩余战机图标。 */
  A.lives = function (g, n) {
    for (let i = 0; i < n; i++) A.ship(g, 14 + i * 14, 168);
  };

  /**
   * 街机后期：荧光屏的暗底、荧光发光、扫描线、暗角、轻微颗粒，再加玻璃反光与圆角屏框。
   * @param {CanvasRenderingContext2D} ctx
   * @param {{W:number,H:number,u:number}} s
   * @param {{bezel?:boolean}} [o] bezel 为 false 时不画屏框与玻璃反光
   */
  A.finish = function (ctx, s, o = {}) {
    const u = s.u;
    // 荧光屏不发光的地方也不是纯黑：整屏抬一点带蓝的暗底
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = '#05070E';
    ctx.fillRect(0, 0, s.W, s.H);
    ctx.restore();
    wk.post.crt(ctx, s, { lines: 0.4, glow: 0.6, spacing: 4 });
    wk.post.grain(ctx, s, { amount: 0.06, size: 1.2 });
    if (o.bezel === false) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // 玻璃屏面：左上角一片很淡的反光
    const gl = ctx.createRadialGradient(0.2 * s.W, -0.1 * s.H, 0, 0.2 * s.W, -0.1 * s.H, 0.75 * s.H);
    gl.addColorStop(0, 'rgba(255,255,255,0.09)');
    gl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(0, 0, s.W, s.H);
    // 屏框：圆角屏面之外是机壳，屏面边上一圈压暗、一道细亮线
    const m = 14 * u, r = 70 * u;
    ctx.fillStyle = '#17171F';
    ctx.beginPath();
    ctx.rect(0, 0, s.W, s.H);
    ctx.roundRect(m, m, s.W - 2 * m, s.H - 2 * m, r);
    ctx.fill('evenodd');
    ctx.lineWidth = 10 * u;
    ctx.strokeStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath(); ctx.roundRect(m + 5 * u, m + 5 * u, s.W - 2 * m - 10 * u, s.H - 2 * m - 10 * u, r - 5 * u); ctx.stroke();
    ctx.lineWidth = 2 * u;
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath(); ctx.roundRect(m, m, s.W - 2 * m, s.H - 2 * m, r); ctx.stroke();
    ctx.restore();
  };
})();
