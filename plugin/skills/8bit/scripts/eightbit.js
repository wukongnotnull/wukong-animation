/* 8-bit 像素 · 风格积木 —— 挂在 wk.eightbit 下。依赖 wk.px（pixel）。
 * 8 位游戏机的画面：240×135 的低分辨率（1080p 下正好放大 8 倍，满幅无黑边）、三十种以内的固定颜色、16 格一块拼成的关卡、
 * 两三帧的小人动画、点阵字的状态栏。所有东西画在像素缓冲上，最后整数倍放大。坐标单位为像素格。
 * 关卡题材是原创的「草甸与石台」：草地、青苔石台、挂铃木架、宝石、烽火台。
 */
(function () {
  'use strict';
  const X = wk.px;
  const B = (wk.eightbit = {});

  /** 固定调色板（STYLE.md「2. 色彩」） */
  B.palette = {
    black: '#000000', white: '#F8F8F8', sky: '#6CB8F0', skyLow: '#A8DCF8', mount: '#7088C8', mountDark: '#5068A8',
    pine: '#389868', pineDark: '#207850', grass: '#58C048', grassLight: '#98E060', dirt: '#B87840', dirtDark: '#885028', wood: '#583018',
    stone: '#A8A8B0', stoneLight: '#D0D0D8', stoneDark: '#686878', gold: '#F8B800', goldDark: '#A87000', gem: '#40E0D0', gemDark: '#108880',
    red: '#D82800', flame: '#F87818', steel: '#B0B8C8', steelDark: '#687088', blue: '#2858D8', navy: '#182868', skin: '#F8C0A8',
  };
  const P = B.palette;
  B.colors = Object.values(P);
  B.W = 240; B.H = 135;
  /** 地面顶边的 y（角色站在这条线上）。 */
  B.GROUND = 110;

  /** 主角（12×16，两帧跑步 + 一帧跳）：红缨头盔、蓝战袍、红披风的小骑士，面朝右。 */
  const HERO = {
    run1: ['.....pp.....', '....hhhhp...', '...hhhhhh...', '...hhkkwh...', '...hhhhhh...', '....dhhd....', '.c..tttt....', '.cctttttts..', '.cctggggt...', '..cttttttt..', '..c.tttt....', '....nnnn....', '...nn..nn...', '..nnn...nn..', '..ll.....ll.', '.lll.....lll'],
    run2: ['.....pp.....', '....hhhhp...', '...hhhhhh...', '...hhkkwh...', '...hhhhhh...', '....dhhd....', '..c.tttt....', '.cctttttt...', '.cctggggts..', '.ccttttttt..', '....tttt....', '....nnnn....', '....nnnn....', '....nnnn....', '....llll....', '....lllll...'],
    jump: ['.....pp...s.', '....hhhhp.t.', '...hhhhhh.t.', '...hhkkwhtt.', '...hhhhhht..', '....dhhd....', '....tttt....', '.cctttttt...', 'ccctggggt...', 'cc.tttttt...', '....tttt....', '...nnnnnn...', '..nnn..nnn..', '..ll....ll..', '............', '............'],
  };
  const HC = { p: P.red, h: P.steel, d: P.steelDark, k: P.black, w: P.white, t: P.blue, g: P.gold, n: P.navy, l: P.wood, c: P.red, s: P.skin };
  /** 画主角。pose: 'run1' | 'run2' | 'jump'；(x, y) 为左上角，脚底在 y + 16。 */
  B.hero = (g, x, y, pose, flip) => X.sprite(g, HERO[pose], HC, x, y, { flip });

  /** 天空与远景：两段色的天、云、雪山、松林（scroll 为横向卷动量，t 让云自己慢慢飘）。 */
  B.backdrop = function (g, scroll, t = 0) {
    const G = B.GROUND;
    X.rect(g, 0, 0, B.W, B.H, P.sky);
    X.rect(g, 0, G - 36, B.W, 36, P.skyLow);
    for (let x = 0; x < B.W; x += 2) { X.rect(g, x, G - 38, 1, 1, P.skyLow); X.rect(g, x + 1, G - 37, 1, 1, P.skyLow); if (x % 4 === 0) X.rect(g, x, G - 40, 1, 1, P.skyLow); }
    const co = scroll * 0.1 + t * 2;
    for (let i = Math.floor(co / 120) - 1, n = 0; n < 5; n++, i++) {
      const x = Math.round(i * 120 - co) + 16, y = 18 + (((i % 3) + 3) % 3) * 9;
      X.rect(g, x + 7, y - 3, 12, 4, P.white); X.rect(g, x + 3, y, 26, 4, P.white); X.rect(g, x, y + 3, 34, 4, P.white);
      X.rect(g, x + 2, y + 6, 30, 1, P.skyLow);
    }
    const mo = scroll * 0.2;
    for (let i = Math.floor(mo / 140) - 1, n = 0; n < 4; n++, i++) {
      const x = Math.round(i * 140 - mo);
      for (const [cx, h] of [[48, 50], [106, 34]]) {
        for (let r = 0; r < h; r++) {
          X.rect(g, x + cx - r, G - h + r, r, 1, P.mount);
          X.rect(g, x + cx, G - h + r, r + 1, 1, P.mountDark);
          if (r < h * 0.22 + (r % 3)) X.rect(g, x + cx - r, G - h + r, 2 * r + 1, 1, P.white);
        }
      }
    }
    const po = scroll * 0.5;
    for (let i = Math.floor(po / 19) - 1, n = 0; n < 16; n++, i++) {
      const cx = Math.round(i * 19 - po) + 7, h = 15 + ((((i * 7) % 3) + 3) % 3) * 4, top = G - h;
      X.rect(g, cx, G - 3, 1, 3, P.pineDark);
      for (let k = 0; k < 3; k++) for (let r = 0; r < 6; r++) {
        const w = r + k * 2, y = Math.round(top + k * ((h - 8) / 3) + r);
        X.rect(g, cx - w, y, w, 1, P.pine);
        X.rect(g, cx, y, w + 1, 1, P.pineDark);
      }
    }
  };

  /** 草地：浅绿草尖、草皮、带石子的土层，scroll 卷动。 */
  B.ground = function (g, scroll, y = B.GROUND) {
    for (let gx = -Math.round(((scroll % 16) + 16) % 16) - 16; gx < B.W + 16; gx += 16) {
      X.rect(g, gx, y + 6, 16, B.H - y - 6, P.dirt);
      X.rect(g, gx, y, 16, 6, P.grass);
      X.rect(g, gx, y, 16, 2, P.grassLight);
      for (const tx of [2, 7, 12]) X.rect(g, gx + tx, y + 6, 2, 2, P.grass);
      X.rect(g, gx + 5, y - 1, 1, 1, P.grassLight); X.rect(g, gx + 13, y - 2, 1, 2, P.grassLight);
      for (const [px, py, w] of [[3, 11, 3], [10, 17, 2], [6, 21, 3], [13, 9, 1]]) X.rect(g, gx + px, y + py, w, 2, P.dirtDark);
    }
  };

  /** 青苔石台（宽 w 取 16 的倍数，高 12）：浮在空中的落脚处。 */
  B.platform = function (g, x, y, w) {
    x = Math.round(x);
    X.rect(g, x, y, w, 12, P.stone);
    X.rect(g, x, y + 10, w, 2, P.stoneDark);
    for (let i = 0; i < w; i += 16) {
      X.rect(g, x + i, y + 3, 1, 9, P.stoneDark);
      X.rect(g, x + i + 8, y + 6, 6, 1, P.stoneLight);
      X.rect(g, x + i + 4, y + 3, 2, 3, P.grass);
      X.rect(g, x + i + 11, y + 3, 2, 2, P.grass);
    }
    X.rect(g, x - 1, y, w + 2, 3, P.grass);
    X.rect(g, x - 1, y, w + 2, 1, P.grassLight);
  };

  /** 长青苔的石头（16×10，立在地面上）。 */
  B.rock = function (g, x, y = B.GROUND) {
    x = Math.round(x);
    X.rect(g, x + 2, y - 10, 12, 10, P.stone); X.rect(g, x, y - 6, 16, 6, P.stone);
    X.rect(g, x + 10, y - 8, 4, 8, P.stoneDark); X.rect(g, x + 13, y - 5, 3, 5, P.stoneDark);
    X.rect(g, x + 4, y - 8, 3, 1, P.stoneLight);
    X.rect(g, x + 2, y - 11, 12, 2, P.grass); X.rect(g, x + 3, y - 11, 6, 1, P.grassLight);
  };

  /** 挂铃木架：立柱在 x + 16，横梁伸向左边，铜铃挂在 x（中心）；swing -1..1 为铃的摆动。 */
  B.bell = function (g, x, swing = 0, y = B.GROUND) {
    x = Math.round(x);
    const top = y - 58, dx = Math.round(swing * 3);
    X.rect(g, x + 15, top, 3, 58, P.dirtDark); X.rect(g, x + 17, top, 1, 58, P.wood);
    X.rect(g, x - 4, top + 3, 24, 3, P.dirtDark); X.rect(g, x - 4, top + 5, 24, 1, P.wood);
    X.line(g, x + 9, top + 12, x + 15, top + 6, P.wood);
    X.line(g, x, top + 6, x + dx, top + 10, P.wood);
    const bx = x + dx, by = top + 10;
    X.rect(g, bx - 1, by, 3, 2, P.gold); X.rect(g, bx - 3, by + 2, 7, 6, P.gold); X.rect(g, bx - 4, by + 8, 9, 2, P.gold);
    X.rect(g, bx - 2, by + 3, 1, 4, P.white); X.rect(g, bx + 3, by + 2, 1, 6, P.goldDark); X.rect(g, bx + 2, by + 8, 3, 2, P.goldDark);
    X.rect(g, bx - 1 + dx, by + 10, 2, 2, P.goldDark);
  };
  /** 铃底边相对地面的高度（主角头顶到这里算敲到）。 */
  B.BELL_H = 36;

  const GEM = ['..www..', '.wgggd.', 'wgggggd', 'gggggdd', '.gggdd.', '..gdd..', '...d...'];
  /** 宝石（7×7）：t 驱动闪光。 */
  B.gem = function (g, x, y, t) {
    x = Math.round(x); y = Math.round(y);
    X.sprite(g, GEM, { w: P.white, g: P.gem, d: P.gemDark }, x, y);
    const f = Math.floor(Math.max(0, t) * 8) % 6;
    if (f === 0) { X.rect(g, x + 7, y - 1, 1, 3, P.white); X.rect(g, x + 6, y, 3, 1, P.white); } else if (f === 1) X.rect(g, x + 7, y, 1, 1, P.white);
  };

  /** 烽火台：石柱与火盆；lit 0..1 火苗升起的程度，t 驱动火苗跳动。x 为石柱左边。 */
  B.beacon = function (g, x, lit = 0, t = 0, y = B.GROUND) {
    x = Math.round(x);
    X.rect(g, x, y - 34, 14, 34, P.stone); X.rect(g, x + 10, y - 34, 4, 34, P.stoneDark);
    for (let r = 0; r < 4; r++) { X.rect(g, x, y - 34 + r * 9, 14, 1, P.stoneDark); X.rect(g, x + (r % 2 ? 4 : 8), y - 33 + r * 9, 1, 8, P.stoneDark); }
    X.rect(g, x - 2, y - 4, 18, 4, P.stoneDark);
    X.rect(g, x - 4, y - 40, 22, 3, P.stoneDark); X.rect(g, x - 2, y - 37, 18, 3, P.stoneDark); X.rect(g, x - 4, y - 40, 22, 1, P.stoneLight);
    if (lit <= 0) return;
    const f = Math.floor(t * 10) % 3, h = Math.max(2, Math.round(18 * wk.clamp(lit)));
    for (let r = 0; r < h; r++) {
      const k = r / h, w = Math.max(1, Math.round((k < 0.35 ? 4 + k * 12 : 8 * (1 - k) + 1) * (0.6 + 0.4 * lit))), sway = r > h * 0.5 ? [0, 1, -1][f] : 0;
      X.rect(g, x + 7 - w + sway, y - 41 - r, w * 2, 1, k > 0.6 ? P.red : P.flame);
      if (k < 0.55 && w > 2) X.rect(g, x + 7 - w + 2 + sway, y - 41 - r, w * 2 - 4, 1, P.gold);
    }
    for (let i = 0; i < 4; i++) {
      const u = (t * 1.4 + i * 0.27) % 1;
      X.rect(g, x + 7 + [-5, 3, -2, 6][i] + [0, 1, 0, -1][(f + i) % 4], y - 44 - h - Math.round(u * 16), 1, 1, u < 0.5 ? P.gold : P.flame);
    }
  };

  /** 状态栏：左边红心（命数）与宝石数，右边分数。 */
  B.hud = function (g, score, gems, lives = 3) {
    X.text(g, '♥'.repeat(lives), 6, 5, { color: P.red, shadow: P.navy });
    X.sprite(g, GEM, { w: P.white, g: P.gem, d: P.gemDark }, 32, 5);
    X.text(g, `x${String(gems).padStart(2, '0')}`, 42, 5, { color: P.white, shadow: P.navy });
    X.text(g, String(score).padStart(6, '0'), B.W - 6, 5, { color: P.white, shadow: P.navy, align: 'right' });
  };
})();
