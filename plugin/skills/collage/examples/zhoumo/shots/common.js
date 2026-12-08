// 《我的周末》：一页牛皮纸上的拼贴。world(T) 按量化后的全片时间（一拍二，每秒 15 张）画出这一页此刻的样子，
// 坐标是 1920×1080 的设计像素；四个镜头只是取景不同，镜头之间用「推拉」衔接（取景也按一拍二跳）。
(function () {
  const C = wk.collage, K = C.palette;

  // ───────────── 纸片清单：贴上的时刻、位置、材质、边 ─────────────
  // edges：上右下左，c 剪刀直边、t 手撕毛边
  const PIECES = [
    { id: 'clip', at: 0.3, x: 900, y: 360, w: 420, h: 300, rot: 0.08, material: 'news', edges: 'cctt' },
    { id: 'title', at: 0.55, x: 440, y: 270, w: 560, h: 280, rot: -0.05, material: 'card', color: K.yellow, edges: 'tttt' },
    { id: 'stars', at: 4.65, x: 1330, y: 270, w: 470, h: 340, rot: 0.04, material: 'stars', edges: 'cctc' },
    { id: 'sky', at: 4.95, x: 1060, y: 420, w: 900, h: 540, rot: -0.03, material: 'card', color: K.blue, edges: 'cctc', peel: true },
    { id: 'sun', at: 5.25, x: 880, y: 320, w: 260, h: 260, rot: 0, material: 'card', color: K.orange, shape: 'circle' },
    { id: 'strip', at: 5.95, x: 640, y: 830, w: 620, h: 190, rot: 0.06, material: 'news', edges: 'tccc' },
    { id: 'ground', at: 6.2, x: 1080, y: 800, w: 1000, h: 220, rot: -0.02, material: 'grid', edges: 'tccc' },
    { id: 'road', at: 6.7, x: 1100, y: 928, w: 860, h: 56, rot: 0.015, material: 'card', color: K.red, edges: 'cccc' },
    { id: 'dots', at: 6.9, x: 300, y: 650, w: 300, h: 380, rot: -0.07, material: 'dots', color: K.teal, edges: 'ctcc' },
    { id: 'tag', at: 7.1, x: 330, y: 515, w: 320, h: 84, rot: 0.05, material: 'card', color: K.black, edges: 'cccc', text: '周六 · 周日', ink: '#FFFFFF' },
    { id: 'note', at: 7.3, x: 1660, y: 640, w: 270, h: 210, rot: 0.07, material: 'grid', edges: 'cctc', text: '天气：晴', ink: K.red },
  ];
  // 网点剪影（物件先画成灰度再转网点，四周一圈白边）
  const CUTS = [
    { id: 'moon', at: 4.7, kind: 'moon', x: 1450, y: 190, w: 120, h: 120, rot: 0.2, step: 5 },
    { id: 'sunB', at: 5.45, kind: 'sun', x: 870, y: 310, w: 300, h: 300, rot: 0 },
    { id: 'mount', at: 5.7, kind: 'mountains', x: 1060, y: 560, w: 860, h: 300, rot: 0.01 },
    { id: 'bike', at: 6.45, kind: 'bicycle', x: 1000, y: 735, w: 420, h: 260, rot: -0.03 },
  ];
  // 绘制顺序（下层先画）
  const ORDER = ['clip', 'title', 'stars', 'moon', 'sky', 'sun', 'sunB', 'mount', 'strip', 'ground', 'bike', 'road', 'dots', 'tag', 'note'];
  const BY = Object.fromEntries([...PIECES, ...CUTS].map((p) => [p.id, p]));

  // 撕开天空的右上角（纸片局部坐标：中心为原点）
  const PEEL = { a: [60, -300], b: [480, 120], t0: 8.1, t1: 9.5 };
  const TAPES = [
    { id: 'tp1', at: 2.4, x: 700, y: 150, w: 170, h: 46, rot: 0.55 },
    { id: 'tp2', at: 11.2, x: 625, y: 650, w: 150, h: 44, rot: 0.7 },
    { id: 'tp3', at: 11.45, x: 1575, y: 705, w: 160, h: 44, rot: 0.5 },
    { id: 'tp4', at: 11.7, x: 345, y: 760, w: 150, h: 42, rot: -0.4 },
  ];
  const STAPLES = [{ at: 11.95, x: 196, y: 505, rot: 0.1 }, { at: 12.1, x: 466, y: 520, rot: 0.02 }];

  // 取景：[cx, cy, zoom]
  const MID = [660, 380, 1.5], FULL = [960, 540, 1], CLOSE = [1310, 370, 1.65];
  const CAM = [[0, MID], [3.5, MID], [4.6, FULL, 'sineInOut'], [7.5, FULL], [9.1, CLOSE, 'sineInOut'], [10.5, CLOSE], [12.1, FULL, 'sineInOut']];
  function track(keys, t) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1, e] = keys[i];
      if (t <= t1) { const [t0, v0] = keys[i - 1], k = wk.seg(t, t0, t1, e); return v0.map((a, j) => a + (v1[j] - a) * k); }
    }
    return keys[keys.length - 1][1];
  }
  function cam(T) {
    const v = track(CAM.map(([t, c, e]) => [t, [c[0], c[1], Math.log(c[2])], e]), T);
    return { cx: v[0], cy: v[1], zoom: Math.exp(v[2]) };
  }
  function stage(ctx, s, v, draw) {
    const tall = s.orientation === 'portrait', sc = tall ? s.H / 1080 : s.W / 1920;
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(sc * v.zoom, sc * v.zoom);
    ctx.translate(-v.cx, -v.cy);
    draw();
    ctx.restore();
  }

  function drawItem(ctx, id, T) {
    const p = BY[id], k = C.stick(T, p.at);
    if (k <= 0) return;
    if (p.kind) { C.cutout(ctx, { ...p, k, t: T }); return; }
    const o = { ...p, k, t: T };
    if (p.text) o.draw = (g, w, h) => C.hand(g, p.text, { x: w / 2, y: h / 2 + 2, size: h * (p.id === 'note' ? 0.26 : 0.52), color: p.ink, align: 'center' });
    if (p.id === 'note') o.draw = (g, w, h) => { C.hand(g, '天气：晴', { x: w / 2, y: h * 0.38, size: 52, color: K.red, align: 'center', rot: -0.04 }); C.hand(g, '风很轻', { x: w / 2, y: h * 0.68, size: 40, color: K.blue, align: 'center', rot: 0.03 }); };
    if (p.peel && T >= PEEL.t0) C.peel(ctx, { ...o, a: PEEL.a, b: PEEL.b }, wk.seg(T, PEEL.t0, PEEL.t1, 'sineInOut'), 'base');
    else C.piece(ctx, o);
  }

  function world(ctx, T) {
    C.table(ctx);
    C.page(ctx, { x: 60, y: 40, w: 1800, h: 1000 });
    for (const id of ORDER) {
      drawItem(ctx, id, T);
      if (id === 'title') {
        // 标题上的贴纸字母与手写「我的」
        C.letters(ctx, '周末', { id: 'lt', x: 255, y: 300, size: 180, t: T, k: (i) => C.stick(T, 0.85 + i * 0.3), styles: [{ material: 'card', color: K.red, ink: '#FFFFFF', font: 'Noto Sans SC', rot: -0.1 }, { material: 'news', ink: K.black, font: 'ZCOOL XiaoWei', rot: 0.08, edges: 'tcct' }] });
        C.hand(ctx, '我的', { x: 190, y: 172, size: 64, color: K.black, rot: -0.12, k: wk.seg(T, 1.6, 2.2) });
      }
    }
    // 天空翻起的角压在后贴的纸片上面，最后画
    if (T >= PEEL.t0) { const p = BY.sky; C.peel(ctx, { ...p, k: 1, t: T, a: PEEL.a, b: PEEL.b }, wk.seg(T, PEEL.t0, PEEL.t1, 'sineInOut'), 'flap'); }
    // 撕开后露出来的地方写一句「看星星」
    C.hand(ctx, '看星星', { x: 1385, y: 335, size: 50, color: '#FFFFFF', rot: -0.08, k: wk.seg(T, 9.6, 10.2) });
    // 胶带、订书钉
    for (const tp of TAPES) { const k = C.stick(T, tp.at, 0.27); if (k > 0) C.tape(ctx, { ...tp, k, t: T }); }
    for (const st of STAPLES) { const k = C.stick(T, st.at, 0.2); if (k > 0) C.staple(ctx, { ...st, k }); }
    // 涂鸦：出发的箭头、标题下划线、月亮旁的小星星、心、太阳外的一圈
    C.hand(ctx, '出发！', { x: 1240, y: 838, size: 60, color: K.red, rot: -0.06, k: wk.seg(T, 12.15, 12.5) });
    const [arc, head] = C.arrow([1235, 815], [1150, 735], [1180, 790], 22);
    C.scribble(ctx, { pts: arc, k: wk.seg(T, 12.5, 12.8), color: K.red, width: 6 });
    C.scribble(ctx, { pts: head, k: wk.seg(T, 12.8, 12.93), color: K.red, width: 6 });
    C.scribble(ctx, { pts: C.doodle('underline', 225, 428, 430, 3), k: wk.seg(T, 12.95, 13.3), color: K.red, width: 7 });
    [[1300, 145, 30], [1372, 260, 22], [1255, 255, 18]].forEach(([x, y, sz], i) => C.scribble(ctx, { pts: C.doodle('star', x, y, sz, 20 + i), k: wk.seg(T, 13.3 + i * 0.13, 13.5 + i * 0.13), color: '#FFFFFF', width: 3.5 }));
    C.scribble(ctx, { pts: C.doodle('heart', 545, 470, 50, 4), k: wk.seg(T, 13.7, 14.0), color: K.pink, width: 5 });
    C.scribble(ctx, { pts: C.doodle('loop', 875, 312, 400, 5), k: wk.seg(T, 13.95, 14.35), color: K.black, width: 5 });
  }

  wk.film = {
    render(ctx, s) {
      const T = C.onTwos(s.gt);
      C.base = s.W / 1920;
      C.res = C.base * 2;
      ctx.fillStyle = K.table;
      ctx.fillRect(0, 0, s.W, s.H);
      stage(ctx, s, cam(s.gt), () => world(ctx, T)); // 取景连续移动（不按一拍二跳），推拉才不顿
    },
  };
})();
