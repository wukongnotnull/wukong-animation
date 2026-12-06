/* 16-bit RPG · 风格积木 —— 挂在 wk.rpg 下。依赖 wk.px（pixel）。
 * 16 位角色扮演游戏的画面：320×180 的俯视地图，16×16 图块拼成草地、小路、水面、树、房子；
 * 角色四方向行走两帧；底部蓝色对话框逐字出字；宝箱、道具获得提示。颜色比 8-bit 丰富，有简单的明暗。
 */
(function () {
  'use strict';
  const X = wk.px;
  const R = (wk.rpg = {});

  /** 调色板（STYLE.md「2. 色彩」） */
  R.palette = {
    grass: '#58A848', grass2: '#4A9040', grassHi: '#88D070', path: '#D8B878', path2: '#C0A060', water: '#3870D0', water2: '#5890E8', waterHi: '#A8D0F8',
    trunk: '#704828', leaf: '#287830', leaf2: '#38A048', leafHi: '#70C858', roof: '#C04838', roof2: '#902828', wall: '#E8D8B0', wall2: '#B8A078', door: '#583818',
    skin: '#F8C8A0', hair: '#583020', tunic: '#3858C8', tunic2: '#203890', cape: '#D04040', boot: '#402818', white: '#F8F8F8', black: '#181818',
    beard: '#E0E0E0', robe: '#7850A0', robe2: '#503070', gold: '#F8C838', gold2: '#B88818', box: '#2840A0', box2: '#182868', flower: '#F87898',
  };
  const P = R.palette;
  R.W = 320; R.H = 180; R.T = 16;

  /** 一块图块（16×16）。kind: 'g' 草、'p' 路、'w' 水、'f' 草加花。t 用于水面波光。 */
  R.tile = function (g, kind, x, y, t = 0, seed = 0) {
    const r = wk.rng(seed + 11);
    if (kind === 'w') {
      X.rect(g, x, y, 16, 16, P.water);
      const ph = Math.floor(t * 3 + seed) % 4;
      X.rect(g, x + ((ph * 4 + 2) % 14), y + 4, 4, 1, P.water2); X.rect(g, x + ((ph * 4 + 9) % 14), y + 11, 3, 1, P.waterHi);
      return;
    }
    const base = kind === 'p' ? P.path : P.grass, dark = kind === 'p' ? P.path2 : P.grass2;
    X.rect(g, x, y, 16, 16, base);
    for (let i = 0; i < 5; i++) X.rect(g, x + Math.floor(r() * 15), y + Math.floor(r() * 15), 1, 1, dark);
    if (kind !== 'p') for (let i = 0; i < 2; i++) { const tx = x + Math.floor(r() * 13), ty = y + Math.floor(r() * 13); X.rect(g, tx, ty, 1, 2, P.grassHi); X.rect(g, tx + 2, ty, 1, 2, P.grassHi); }
    if (kind === 'f') { X.rect(g, x + 5, y + 6, 2, 2, P.flower); X.rect(g, x + 10, y + 10, 2, 2, P.white); }
  };

  /** 地图：rows 为字符网格（g 草、p 路、w 水、f 花），scroll 为 [sx, sy]。 */
  R.map = function (g, rows, t) {
    rows.forEach((row, j) => [...row].forEach((ch, i) => R.tile(g, ch, i * 16, j * 16, t, i * 31 + j * 17)));
  };

  /** 树（16×24，底部对齐在 (x, y) 所在图块）。 */
  R.tree = function (g, x, y) {
    X.rect(g, x + 6, y + 10, 4, 6, P.trunk);
    X.disc(g, x + 8, y + 2, 8, P.leaf);
    X.disc(g, x + 7, y, 6, P.leaf2);
    X.rect(g, x + 4, y - 4, 3, 2, P.leafHi);
    X.rect(g, x + 2, y + 8, 12, 2, P.leaf);
  };

  /** 房子（48×40）：屋顶、墙、门、窗。 */
  R.house = function (g, x, y) {
    for (let r = 0; r < 16; r++) X.rect(g, x - 2 + r, y + r, 52 - r * 2, 1, r < 2 ? P.roof2 : P.roof);
    for (let r = 2; r < 16; r += 3) X.rect(g, x + r, y + r, 48 - r * 2, 1, P.roof2);
    X.rect(g, x + 2, y + 16, 44, 24, P.wall);
    X.rect(g, x + 2, y + 38, 44, 2, P.wall2);
    X.rect(g, x + 20, y + 24, 8, 16, P.door);
    X.rect(g, x + 8, y + 22, 7, 7, P.box2); X.rect(g, x + 33, y + 22, 7, 7, P.box2);
    X.rect(g, x + 9, y + 23, 2, 2, P.waterHi); X.rect(g, x + 34, y + 23, 2, 2, P.waterHi);
  };

  const HERO = {
    down: [['.....hhhh.....', '....hhhhhh....', '....hsssshh...', '....seksek....', '.....ssss.....', '...cttttttc...', '..sctttttts...', '..sctttttts...', '...cttttttc...', '....tttttt....', '....bb..bb....', '....bb..bb....'], ['.....hhhh.....', '....hhhhhh....', '....hsssshh...', '....seksek....', '.....ssss.....', '...cttttttc...', '..sctttttts...', '..sctttttts...', '...cttttttc...', '....tttttt....', '....bb...bb...', '...bb....bb...']],
    up: [['.....hhhh.....', '....hhhhhh....', '....hhhhhh....', '....hhhhhh....', '.....hhhh.....', '...cccccccc...', '..scccccccs...', '..scccccccs...', '...cccccccc...', '....cccccc....', '....bb..bb....', '....bb..bb....'], ['.....hhhh.....', '....hhhhhh....', '....hhhhhh....', '....hhhhhh....', '.....hhhh.....', '...cccccccc...', '..scccccccs...', '..scccccccs...', '...cccccccc...', '....cccccc....', '...bb....bb...', '....bb...bb...']],
  };
  const HC = { h: P.hair, s: P.skin, e: P.black, k: P.black, t: P.tunic, c: P.cape, b: P.boot };
  /** 主角（14×12 俯视，两帧）：dir 'down' | 'up'；step 为帧序号。 */
  R.hero = (g, x, y, dir, step) => X.sprite(g, HERO[dir][step % 2], HC, x, y);

  const ELDER = ['.....wwww.....', '....wssssw....', '....seksek....', '....bbbbbb....', '...rbbbbbbr...', '..srrrrrrrrs..', '..srrrrrrrrs..', '...rrrrrrrr...', '...rrrrrrrr.d.', '...RRRRRRRR.d.', '....RR..RR..d.', '....RR..RR..d.'];
  /** 村长（14×12）：白胡子、紫袍、手杖。 */
  R.elder = (g, x, y) => X.sprite(g, ELDER, { w: P.beard, s: P.skin, e: P.black, k: P.black, b: P.beard, r: P.robe, R: P.robe2, d: P.trunk }, x, y);

  /** 宝箱（16×12）：open 0..1。 */
  R.chest = function (g, x, y, open = 0) {
    X.rect(g, x, y + 4, 16, 8, P.trunk);
    X.rect(g, x, y + 4, 16, 1, P.black);
    X.rect(g, x + 7, y + 6, 2, 3, P.gold);
    if (open < 0.5) { X.rect(g, x, y, 16, 5, P.trunk); X.rect(g, x, y, 16, 1, P.gold2); X.rect(g, x + 7, y + 2, 2, 3, P.gold); }
    else { X.rect(g, x, y - 3, 16, 3, P.trunk); X.rect(g, x, y - 3, 16, 1, P.gold2); X.rect(g, x + 2, y + 4, 12, 2, P.black); }
  };

  /**
   * 对话框：屏幕底部蓝底白边框，说话人名牌，逐字出现的中文，末尾闪烁的▼。
   * @param {CanvasRenderingContext2D} g
   * @param {{name?:string, lines:string[], count:number, t:number, rise?:number}} o count 已出现的字数；rise 0..1 对话框从底部升起
   */
  R.dialog = function (g, o) {
    const rise = wk.ease.cubicOut(wk.clamp(o.rise ?? 1));
    if (rise <= 0) return;
    g.save();
    g.translate(0, Math.round((1 - rise) * 72));
    X.box(g, 8, 120, 304, 54, { bg: P.box, border: P.white, inner: P.box2 });
    if (o.name) { X.box(g, 14, 110, 52, 16, { bg: P.box, border: P.white, inner: P.box2 }); X.cjk(g, o.name, 40, 111, { size: 11, color: P.gold, align: 'center' }); }
    let left = o.count;
    o.lines.forEach((ln, i) => { if (left <= 0) return; X.cjk(g, ln, 20, 130 + i * 18, { size: 12, color: P.white, count: left }); left -= [...ln].length; });
    const total = o.lines.reduce((a, l) => a + [...l].length, 0);
    if (o.count >= total && Math.floor(o.t * 3) % 2 === 0) { X.rect(g, 298, 162, 5, 1, P.white); X.rect(g, 299, 163, 3, 1, P.white); X.rect(g, 300, 164, 1, 1, P.white); }
    g.restore();
  };

  /** 道具获得提示：屏幕中上部的小框。 */
  R.banner = function (g, text, k) {
    if (k <= 0) return;
    const w = 150, x = 85, y = 22 - Math.round((1 - wk.ease.cubicOut(wk.clamp(k))) * 30);
    X.box(g, x, y, w, 22, { bg: P.box, border: P.white, inner: P.box2 });
    X.cjk(g, text, 160, y + 4, { size: 12, color: P.white, align: 'center' });
  };
})();
