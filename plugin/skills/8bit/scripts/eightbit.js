/* 8-bit 像素 · 风格积木 —— 挂在 wk.eightbit 下。依赖 wk.px（pixel）。
 * 8 位游戏机的画面：256×144 左右的低分辨率、二十几种固定颜色、方块拼成的关卡、
 * 两三帧的小人动画、点阵字的分数栏。所有东西画在像素缓冲上，最后整数倍放大。坐标单位为像素格。
 */
(function () {
  'use strict';
  const X = wk.px;
  const B = (wk.eightbit = {});

  /** 固定调色板（STYLE.md「2. 色彩」） */
  B.palette = {
    black: '#000000', sky: '#5C94FC', white: '#FCFCFC', cloud: '#BCBCBC', green: '#00A800', lime: '#B8F818', dark: '#005800',
    brick: '#C84C0C', brickDark: '#7C0800', ground: '#E09060', gold: '#FCB800', goldDark: '#AC7C00', red: '#D82800', skin: '#FCBCB0', blue: '#0058F8', navy: '#002878', gray: '#787878',
  };
  const P = B.palette;
  B.colors = Object.values(P);
  B.W = 256; B.H = 144;

  /** 主角（12×16，两帧跑步 + 一帧跳）：头盔骑士。 */
  const HERO = {
    run1: ['....hhhh....', '...hhhhhh...', '...hssssh...', '...sekske...', '...ssssss...', '....ssss....', '..bbbbbbbb..', '.sbbbbbbbbs.', '.sbbgbbgbbs.', '..bbbbbbbb..', '..bbbbbbbb..', '...nnnnnn...', '...nn..nn...', '..nnn...nn..', '..ll.....ll.', '.lll....lll.'],
    run2: ['....hhhh....', '...hhhhhh...', '...hssssh...', '...sekske...', '...ssssss...', '....ssss....', '..bbbbbbbb..', '.sbbbbbbbbs.', '.sbbgbbgbbs.', '..bbbbbbbb..', '..bbbbbbbb..', '...nnnnnn...', '....nnnn....', '....nnnn....', '....llll....', '...ll..ll...'],
    jump: ['....hhhh..s.', '...hhhhhh.s.', '...hssssh.s.', '...sekske.s.', '...ssssssbb.', '....ssssbb..', '..bbbbbbbb..', '.sbbbbbbbb..', '.sbbgbbgbb..', '..bbbbbbbb..', '..bbbbbbbb..', '..nnnnnnnn..', '.nnn....nnn.', '.ll......ll.', '............', '............'],
  };
  const HC = { h: P.gray, s: P.skin, e: P.black, k: P.black, b: P.red, g: P.gold, n: P.navy, l: P.brickDark };
  /** 画主角。pose: 'run1' | 'run2' | 'jump'。 */
  B.hero = (g, x, y, pose, flip) => X.sprite(g, HERO[pose], HC, x, y, { flip });

  /** 天空与远景：云、山丘（缓冲坐标，scroll 为横向卷动量）。 */
  B.backdrop = function (g, scroll) {
    X.rect(g, 0, 0, B.W, B.H, P.sky);
    for (let i = -1; i < 5; i++) {
      const x = Math.round(i * 90 - (scroll * 0.3) % 90), y = 20 + (i % 2) * 14;
      X.rect(g, x + 4, y, 28, 8, P.white); X.rect(g, x, y + 4, 36, 6, P.white); X.rect(g, x + 10, y - 4, 14, 6, P.white);
    }
    for (let i = -1; i < 4; i++) {
      const x = Math.round(i * 120 - (scroll * 0.6) % 120);
      for (let r = 0; r < 24; r++) X.rect(g, x + 30 - r * 1.4, 112 - r, 20 + r * 2.8, 1, r < 2 ? P.dark : P.green);
    }
  };

  /** 地面：两层砖地，scroll 卷动。 */
  B.ground = function (g, scroll, y = 112) {
    for (let x = -16; x < B.W + 16; x += 16) {
      const gx = Math.round(x - (scroll % 16));
      for (let row = 0; row < 2; row++) {
        X.rect(g, gx, y + row * 16, 16, 16, P.ground);
        X.rect(g, gx, y + row * 16, 16, 1, P.white);
        X.rect(g, gx + 15, y + row * 16, 1, 16, P.brickDark);
        X.rect(g, gx, y + row * 16 + 15, 16, 1, P.brickDark);
      }
    }
  };

  /** 问号块（16×16）：bumped 0..1 被顶时上弹；used 为 true 时变成空块。 */
  B.block = function (g, x, y, bumped = 0, used = false) {
    const dy = -Math.round(Math.sin(Math.PI * wk.clamp(bumped)) * 5);
    X.rect(g, x, y + dy, 16, 16, P.black);
    X.rect(g, x + 1, y + dy + 1, 14, 14, used ? P.brick : P.gold);
    if (!used) { X.text(g, '?', x + 5, y + dy + 4, { color: P.white, shadow: P.goldDark }); }
    for (const [cx, cy] of [[2, 2], [12, 2], [2, 12], [12, 12]]) X.rect(g, x + cx, y + dy + cy, 2, 2, P.black);
  };

  /** 砖块（16×16）。 */
  B.brick = function (g, x, y) {
    X.rect(g, x, y, 16, 16, P.brick);
    X.rect(g, x, y + 7, 16, 1, P.black); X.rect(g, x, y + 15, 16, 1, P.black);
    X.rect(g, x + 7, y, 1, 7, P.black); X.rect(g, x + 3, y + 8, 1, 7, P.black); X.rect(g, x + 11, y + 8, 1, 7, P.black);
  };

  /** 金币：t 驱动四帧旋转。 */
  B.coin = function (g, x, y, t) {
    const w = [8, 6, 2, 6][Math.floor(t * 10) % 4];
    X.rect(g, Math.round(x + 4 - w / 2), y, w, 14, P.gold);
    if (w > 2) X.rect(g, Math.round(x + 4 - w / 2) + 1, y + 2, 1, 10, P.white);
  };

  /** 旗杆与旗（高 h）。flag 0..1 旗子下降程度。 */
  B.flagpole = function (g, x, y, h, flag = 0) {
    X.rect(g, x, y, 2, h, P.lime);
    X.disc(g, x + 1, y - 2, 3, P.green);
    const fy = Math.round(y + 4 + (h - 24) * wk.clamp(flag));
    for (let r = 0; r < 12; r++) X.rect(g, x - 14 + r, fy + Math.floor(r / 2), 14 - r, 12 - r, P.white);
    X.rect(g, x - 12, fy + 1, 1, 1, P.green);
  };

  /** 分数栏：顶部一行点阵字。 */
  B.hud = function (g, score, coins, time) {
    X.text(g, `HERO  ${String(score).padStart(6, '0')}`, 8, 6, { color: P.white });
    X.text(g, `x${String(coins).padStart(2, '0')}`, 120, 6, { color: P.white });
    X.text(g, `TIME ${String(time).padStart(3, '0')}`, 186, 6, { color: P.white });
  };
})();
