/* 微游戏快闪 · 风格积木 —— 挂在 wk.micro 下。依赖 wk.px（pixel）。
 * 微游戏快闪的画面：240×135 的大颗像素、饱和的纯色底与滚动条纹、一句两个字的大号指令（"接住！"）、
 * 底部燃烧的导火索倒计时、几秒一个小游戏，中间用圆形转场衔接。坐标单位为像素格。
 */
(function () {
  'use strict';
  const X = wk.px;
  const M = (wk.micro = {});

  /** 调色板（STYLE.md「2. 色彩」） */
  M.palette = { ink: '#1B1B2F', white: '#FFFFFF', yellow: '#FFD23F', orange: '#FF8C42', pink: '#FF5E8A', purple: '#8E5BFF', cyan: '#3BCEAC', blue: '#3A86FF', green: '#7BD957', red: '#EE4266', brown: '#9C5B2E' };
  const P = M.palette;
  M.W = 240; M.H = 135;

  /** 斜条纹底：两色斜条纹，随 t 滚动。 */
  M.stripes = function (g, c1, c2, t, w = 12) {
    X.rect(g, 0, 0, M.W, M.H, c1);
    g.fillStyle = c2;
    const off = Math.floor(t * 20) % (w * 2);
    for (let x = -M.H - w * 2; x < M.W + w * 2; x += w * 2) {
      g.beginPath();
      g.moveTo(x + off, 0); g.lineTo(x + off + w, 0); g.lineTo(x + off + w - M.H, M.H); g.lineTo(x + off - M.H, M.H);
      g.closePath(); g.fill();
    }
  };

  /**
   * 大号指令：屏幕中央弹出的两三个字（带粗描边阴影），k 0..1 弹入，之后停住。
   * @param {CanvasRenderingContext2D} g @param {string} text @param {number} k @param {{y?:number, size?:number, color?:string}} [o]
   */
  M.command = function (g, text, k, o = {}) {
    if (k <= 0) return;
    const e = k < 1 ? 1 + Math.sin(k * Math.PI) * 0.25 * (1 - k) : 1, size = Math.round((o.size ?? 28) * e), y = o.y ?? 40;
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [2, 2], [3, 3]]) X.cjk(g, text, M.W / 2 + dx, y - size / 2 + dy, { size, color: P.ink, align: 'center' });
    X.cjk(g, text, M.W / 2, y - size / 2, { size, color: o.color || P.white, align: 'center' });
  };

  /**
   * 导火索倒计时：底部一条导火索从右往左燃烧，火花在燃点闪动，左端是炸弹。k 0..1 已燃比例。
   */
  M.fuse = function (g, k, t) {
    const x0 = 22, x1 = M.W - 10, y = M.H - 10, xf = Math.round(wk.lerp(x1, x0, wk.clamp(k)));
    X.disc(g, 12, y - 1, 8, P.ink);
    X.rect(g, 8, y - 6, 3, 2, P.white);
    for (let x = x0; x < xf; x += 2) X.rect(g, x, y + ((x >> 1) % 2), 2, 1, P.brown);
    const f = Math.floor(t * 16) % 2;
    X.rect(g, xf - 1, y - 2, 3, 3, f ? P.yellow : P.orange);
    X.rect(g, xf + (f ? 2 : -3), y - 4, 1, 1, P.yellow);
  };

  /** 生命心形（左上），lost 为已失去的个数。 */
  M.hearts = function (g, n, lost = 0) {
    for (let i = 0; i < n; i++) X.text(g, '♥', 6 + i * 9, 5, { color: i < n - lost ? P.red : P.ink });
  };

  const APPLE = ['...g..', '..gg..', '.rrrr.', 'rrwrrr', 'rrrrrr', 'rrrrrr', '.rrrr.'];
  /** 苹果（6×7）。 */
  M.apple = (g, x, y) => X.sprite(g, APPLE, { g: P.green, r: P.red, w: P.white }, Math.round(x) - 3, Math.round(y) - 3);

  /** 篮子（24×10）。 */
  M.basket = function (g, x, y) {
    x = Math.round(x) - 12; y = Math.round(y);
    X.rect(g, x, y, 24, 10, P.brown);
    for (let i = 2; i < 24; i += 4) X.rect(g, x + i, y + 1, 1, 8, P.orange);
    X.rect(g, x - 1, y, 26, 2, P.ink);
  };

  /** 大按钮：底座 + 红色按钮，pressed 0..1 按下程度。 */
  M.button = function (g, x, y, pressed) {
    const d = Math.round(4 * wk.clamp(pressed));
    X.rect(g, x - 26, y + 8, 52, 10, P.ink);
    X.rect(g, x - 24, y + 8, 48, 8, '#4A4A6A');
    X.disc(g, x, y + 4 + d, 18, P.ink);
    X.disc(g, x, y + 2 + d, 17, P.red);
    X.rect(g, x - 8, y - 8 + d, 6, 3, P.white);
  };

  const FINGER = ['..ss..', '.ssss.', '.ssss.', '.ssss.', '.ssss.', 'sssssss', 'sssssss', 'sssssss', 'sssssss', '.sssss.', '.sssss.', '.bbbbb.', '.bbbbb.'];
  /** 手指（从上往下按）。 */
  M.finger = (g, x, y) => X.sprite(g, FINGER, { s: '#F7C59F', b: P.blue }, Math.round(x) - 3, Math.round(y), {});

  /**
   * 圆形转场：下一场的底（paint 画出）从中心的圆里扩大出来。k 0..1；收尾时 k 停在 0.85 左右，
   * 下一镜开头用 M.ring 把剩下的外圈收掉，两镜在同一半径处衔接。
   * @param {CanvasRenderingContext2D} g @param {number} k @param {(g:CanvasRenderingContext2D)=>void} paint
   */
  M.wipe = function (g, k, paint) {
    if (k <= 0) return;
    g.save();
    g.beginPath();
    g.arc(M.W / 2, M.H / 2, Math.hypot(M.W, M.H) / 2 * wk.clamp(k), 0, Math.PI * 2);
    g.clip();
    paint(g);
    g.restore();
  };

  /** 圆形转场的后半：上一场的底（paint）只留在半径 k 之外的外圈，k 从 0.85 涨到 1 时外圈消失。 */
  M.ring = function (g, k, paint) {
    if (k >= 1) return;
    g.save();
    g.beginPath();
    g.rect(0, 0, M.W, M.H);
    g.arc(M.W / 2, M.H / 2, Math.hypot(M.W, M.H) / 2 * wk.clamp(k), 0, Math.PI * 2);
    g.clip('evenodd');
    paint(g);
    g.restore();
  };

  /** 分数 / 关卡：右上角点阵字。 */
  M.score = (g, n) => X.text(g, String(n).padStart(3, '0'), M.W - 6, 5, { color: P.white, align: 'right', shadow: P.ink });
})();
