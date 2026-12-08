// 全片同一块分屏版面：数字格、插画格、文字格；每倒数一条，三格滑动重排、数字翻牌、插画褪去再换新。
// 四幅插画（理线、竖放文件、只留一支笔、清桌面）都画在各自的设计稿坐标里，由 wk.countdown.fit 放进插画格。
(function () {
  const D = wk.countdown, P = D.palette;
  const ITEMS = [
    { n: 4, layout: 'A', color: P.coral, title: '把线理成一束', body: '充电线、数据线用扎带收到桌下。' },
    { n: 3, layout: 'B', wrap: { num: 'left' }, color: P.yellow, title: '文件竖着放', body: '平摊会越堆越高，竖起来一眼找到。' },
    { n: 2, layout: 'C', color: P.mint, title: '只留一支笔', body: '其余的收进笔袋，要用再拿。' },
    { n: 1, layout: 'D', wrap: { text: 'down' }, color: P.blue, title: '每天清一次桌面', body: '下班前花一分钟，明天从干净开始。' },
  ];
  const lerpPts = (A, B, k) => A.map((p, i) => [wk.lerp(p[0], B[i][0], k), wk.lerp(p[1], B[i][1], k)]);
  const floor = (c, y) => { c.fillStyle = P.floor; c.fillRect(-3000, y, 8000, 4000); c.fillStyle = P.ink; c.fillRect(-3000, y - 3, 8000, 7); };

  /** 第 4 条 · 理线：桌下四根乱线收成一束、扎上两道扎带。a 0..1 */
  function cables(c, s, r, a) {
    const CAB = [
      { color: P.screen, sx: 380, mess: [[380, 262], [290, 360], [520, 420], [330, 512], [430, 548], [476, 560]] },
      { color: P.coral, sx: 520, mess: [[520, 262], [710, 330], [420, 396], [650, 470], [500, 530], [546, 560]] },
      { color: P.blue, sx: 660, mess: [[660, 262], [560, 340], [810, 392], [560, 498], [720, 536], [616, 560]] },
      { color: P.yellow, sx: 860, mess: [[860, 262], [950, 380], [700, 356], [870, 496], [770, 540], [686, 560]] },
    ];
    D.fit(c, r, 1200, 680, () => {
      const e = wk.ease.cubicInOut(wk.seg(a, 0, 0.68)), tie = wk.seg(a, 0.66, 0.84), sp = wk.seg(a, 0.8, 1);
      floor(c, 606);
      // 桌上：显示器、台灯、杯子
      D.box(c, 420, 14, 340, 158, 14, P.screen);
      D.box(c, 440, 34, 300, 118, 6, '#44445A', 0);
      c.fillStyle = P.coral; c.fillRect(460, 54, 120, 14); c.fillStyle = P.paper; c.fillRect(460, 82, 200, 10); c.fillRect(460, 104, 160, 10);
      D.box(c, 572, 172, 36, 30, 0, P.grey); D.box(c, 514, 190, 152, 14, 7, P.grey);
      D.wire(c, [[962, 192], [948, 100], [866, 56]], P.ink, 12, false);
      D.poly(c, [[884, 26], [816, 46], [838, 100], [904, 72]], P.yellow);
      D.box(c, 904, 186, 116, 16, 8, P.ink, 0);
      c.beginPath(); c.arc(268, 168, 20, -1.25, 1.25); c.lineWidth = 7; c.strokeStyle = P.ink; c.stroke();
      D.box(c, 204, 136, 66, 66, 10, P.white);
      // 桌腿、桌板、插线板
      D.box(c, 100, 240, 36, 366, 4, P.woodDark); D.box(c, 1064, 240, 36, 366, 4, P.woodDark);
      D.box(c, 60, 200, 1080, 44, 8, P.wood);
      D.box(c, 430, 566, 330, 40, 12, P.white);
      D.box(c, 716, 578, 26, 16, 4, P.coral, 4);
      // 四根线：乱 → 齐
      CAB.forEach((cb, i) => {
        const off = (i - 1.5) * 15, px = 476 + i * 70;
        const tidy = [[cb.sx, 262], [wk.lerp(cb.sx, 600 + off, 0.7), 304], [600 + off, 350], [600 + off, 470], [wk.lerp(600 + off, px, 0.6), 524], [px, 560]];
        const sway = (1 - e) * 7, pts = lerpPts(cb.mess, tidy, e).map(([x, y], j) => [x + (j > 0 && j < 5 ? Math.sin(s.gt * 2.2 + i * 1.7 + j) * sway : 0), y]);
        D.wire(c, pts, cb.color, 10);
        D.box(c, cb.sx - 17, 242, 34, 24, 5, P.ink, 0);
        D.box(c, px - 15, 552, 30, 22, 5, cb.color, 5);
      });
      for (const y of [372, 446]) {
        const k = wk.ease.cubicOut(wk.seg(tie, y === 372 ? 0 : 0.4, y === 372 ? 0.6 : 1));
        if (k > 0) D.box(c, 600 - 44 * k, y, 88 * k, 22, 6, P.white, 6);
      }
      D.sparkle(c, 716, 400, 34, wk.seg(sp, 0, 0.6)); D.sparkle(c, 494, 330, 24, wk.seg(sp, 0.2, 0.8), P.coral); D.sparkle(c, 744, 300, 18, wk.seg(sp, 0.4, 1), P.white);
    });
  }

  /** 第 3 条 · 竖放文件：平摊的一叠文件夹一本本立进文件架。a 0..1 */
  function files(c, s, r, a) {
    const COL = [P.blue, P.coral, P.white, P.mint, P.yellow];
    D.fit(c, r, 1200, 680, () => {
      // 墙上的软木板与便签
      D.box(c, 110, 70, 400, 230, 12, '#E8D2A6');
      D.box(c, 144, 104, 96, 84, 4, P.yellow, 5); D.box(c, 268, 126, 96, 84, 4, P.white, 5); D.box(c, 388, 98, 90, 84, 4, P.mint, 5);
      for (const [x, y] of [[192, 110], [316, 132], [433, 104]]) D.disc(c, x, y, 8, P.coral, 4);
      c.fillStyle = P.ink; for (const [x, y, w] of [[160, 140, 60], [160, 158, 44], [284, 162, 60], [284, 180, 40], [404, 134, 54], [404, 152, 38]]) c.fillRect(x, y, w, 6);
      // 桌面
      D.box(c, -3000, 560, 8000, 60, 0, P.wood); c.fillStyle = P.woodDark; c.fillRect(-3000, 620, 8000, 4000); c.fillStyle = P.ink; c.fillRect(-3000, 617, 8000, 7);
      D.box(c, 64, 496, 60, 64, 10, P.white);
      // 文件架（后片、底座）
      D.box(c, 1034, 286, 22, 274, 6, P.grey);
      D.box(c, 640, 536, 420, 24, 6, P.grey);
      // 五本文件夹：最上面的先走
      const order = [4, 3, 2, 1, 0];
      order.forEach((i, o) => {
        const k = wk.stagger(a, o, 5, 0, 0.9, 0.45), e = wk.ease.cubicInOut(k), wob = [0.05, -0.04, 0.03, -0.06, 0.02][i];
        const x = wk.lerp(330 + [10, -14, 6, -8, 12][i], 688 + o * 68, e), y = wk.lerp(540 - i * 38, 344, e) - Math.sin(Math.PI * e) * 70;
        c.save();
        c.translate(x, y);
        c.rotate(wk.lerp(wob, -Math.PI / 2 + [0.02, -0.03, 0.02, -0.02, 0.03][o], e));
        D.box(c, -190, -32, 84, 20, 6, COL[i]);
        D.box(c, -190, -18, 380, 36, 6, COL[i]);
        D.box(c, 70, -9, 90, 18, 3, i === 2 ? P.grey : P.white, 4);
        c.restore();
      });
      D.box(c, 644, 286, 22, 274, 6, P.grey);
      const sp = wk.seg(a, 0.86, 1);
      D.sparkle(c, 330, 470, 36, wk.seg(sp, 0, 0.7)); D.sparkle(c, 452, 410, 22, wk.seg(sp, 0.3, 1), P.white); D.sparkle(c, 1100, 250, 24, wk.seg(sp, 0.2, 0.9), P.coral);
    });
  }

  /** 第 2 条 · 只留一支笔：笔筒里的文具一件件飞进笔袋，只剩一支笔。a 0..1 */
  function pens(c, s, r, a) {
    const TOOLS = [
      { kind: 'ruler', x: 418, ang: -0.42, len: 330 }, { kind: 'pencil', x: 452, ang: -0.2, len: 380 }, { kind: 'marker', x: 548, ang: 0.3, len: 300 },
      { kind: 'scissors', x: 586, ang: 0.5, len: 290 }, { kind: 'brush', x: 520, ang: 0.12, len: 400 }, { kind: 'hi', x: 470, ang: -0.05, len: 270 },
    ];
    const tool = (kind, len) => {
      if (kind === 'ruler') { D.box(c, -22, -len, 44, len, 4, '#FBE7A6'); c.fillStyle = P.ink; for (let y = 24; y < len - 110; y += 26) c.fillRect(-22, -len + y, 16, 5); }
      if (kind === 'pencil') { D.poly(c, [[-14, -len], [0, -len - 44], [14, -len]], '#F4D6AE'); D.box(c, -14, -len, 28, len, 2, P.yellow); D.poly(c, [[-5, -len - 28], [0, -len - 44], [5, -len - 28]], P.ink, 0); }
      if (kind === 'marker') { D.box(c, -19, -len, 38, len, 8, P.white); D.box(c, -19, -len, 38, 96, 8, P.coral); }
      if (kind === 'scissors') { D.box(c, -8, -len + 30, 16, len - 30, 4, P.grey); for (const sg of [-1, 1]) { c.beginPath(); c.ellipse(sg * 24, -len, 20, 28, sg * 0.3, 0, Math.PI * 2); c.lineWidth = 20; c.strokeStyle = P.ink; c.stroke(); c.lineWidth = 8; c.strokeStyle = P.coral; c.stroke(); } }
      if (kind === 'brush') { D.poly(c, [[-14, -len + 60], [0, -len - 20], [14, -len + 60]], P.screen); D.box(c, -14, -len + 56, 28, 40, 3, P.grey); D.box(c, -8, -len + 96, 16, len - 96, 4, P.wood); }
      if (kind === 'hi') { D.box(c, -18, -len + 30, 36, len - 30, 8, P.yellow); D.poly(c, [[-12, -len + 30], [-12, -len + 6], [10, -len - 6], [12, -len + 30]], '#FFF3B8'); }
    };
    D.fit(c, r, 1000, 960, () => {
      // 墙与桌面
      D.box(c, -3000, 800, 8000, 70, 0, P.wood); c.fillStyle = P.woodDark; c.fillRect(-3000, 870, 8000, 4000); c.fillStyle = P.ink; c.fillRect(-3000, 867, 8000, 7);
      // 留下的那支笔
      const keep = wk.ease.cubicInOut(wk.seg(a, 0.78, 1));
      c.save(); c.translate(wk.lerp(500, 486, keep), 640); c.rotate(wk.lerp(0.22, -0.16, keep));
      D.box(c, -15, -430, 30, 430, 14, P.blue); D.box(c, -15, -430, 30, 70, 14, P.screen); D.box(c, 9, -400, 12, 110, 5, P.white, 5);
      c.restore();
      // 其余六件：先拔出来，再横着飞进笔袋
      TOOLS.forEach((tl, i) => {
        const k = wk.stagger(a, i, 6, 0.04, 0.8, 0.5), up = wk.ease.cubicOut(wk.seg(k, 0, 0.4)), go = wk.ease.cubicInOut(wk.seg(k, 0.3, 1));
        const bx = tl.x + Math.sin(tl.ang) * 250 * up, by = 640 - Math.cos(tl.ang) * 250 * up;
        c.save();
        c.translate(wk.lerp(bx, 870, go), wk.lerp(by, 748, go) - Math.sin(Math.PI * go) * 120);
        c.rotate(wk.lerp(tl.ang, -Math.PI / 2, go));
        c.scale(wk.lerp(1, 0.5, go), wk.lerp(1, 0.5, go));
        if (go < 1) tool(tl.kind, tl.len);
        c.restore();
      });
      // 笔筒（盖住笔的下半截）
      D.box(c, 360, 560, 280, 244, 26, P.white);
      c.save(); c.beginPath(); c.roundRect(360, 560, 280, 244, 26); c.clip(); c.fillStyle = P.mint; c.fillRect(360, 640, 280, 78); c.fillStyle = P.ink; c.fillRect(360, 637, 280, 6); c.fillRect(360, 715, 280, 6); c.restore();
      D.box(c, 360, 560, 280, 244, 26, null);
      // 笔袋：文具从左边的口子进去，最后拉链拉上
      D.box(c, 700, 694, 262, 110, 34, P.coral);
      const zip = wk.ease.cubicInOut(wk.seg(a, 0.8, 0.96));
      c.strokeStyle = P.ink; c.lineWidth = 6; c.setLineDash([14, 10]); c.beginPath(); c.moveTo(730, 722); c.lineTo(932, 722); c.stroke(); c.setLineDash([]);
      D.box(c, wk.lerp(916, 730, zip) - 10, 710, 26, 24, 6, P.yellow, 5);
      const sp = wk.seg(a, 0.9, 1);
      D.sparkle(c, 690, 420, 40, wk.seg(sp, 0, 0.7)); D.sparkle(c, 300, 330, 26, wk.seg(sp, 0.2, 0.9), P.white); D.sparkle(c, 770, 560, 22, wk.seg(sp, 0.3, 1), P.mint);
    });
  }

  /** 第 1 条 · 每天清一次桌面：抹布从左擦到右，杂物消失；墙上周历逐日打钩。a 擦桌 0..1，fin 打钩 0..1 */
  function desk(c, s, r, a, fin) {
    D.fit(c, r, 1300, 760, () => {
      c.translate(-200, 30); // 设计稿以书桌为中心：窄高的格子多看到墙和地，放大成宽格后两侧的东西露出来
      const wipe = wk.ease.sineInOut(wk.seg(a, 0.04, 0.8)), cx = wk.lerp(150, 1500, wipe), gone = (x) => 1 - wk.seg(cx - x, -30, 50);
      floor(c, 690);
      D.disc(c, 850, 806, 540, '#C9D6FF', 7, 50);
      // 墙上：搁板与书、挂画（窄高格子里才看得到）、周历；两侧：小画与落地盆栽（放大后露出）
      D.box(c, 250, -120, 520, 22, 6, P.wood);
      [[280, 40, 120, P.coral], [324, 34, 150, P.yellow], [362, 46, 110, P.mint], [412, 30, 136, P.white], [446, 38, 124, P.blue]].forEach(([x, w, h, col]) => D.box(c, x, -120 - h, w, h, 4, col));
      D.disc(c, 660, -212, 30, P.mint, 7, 44); D.disc(c, 694, -220, 26, P.mint, 7, 40); D.box(c, 640, -188, 70, 68, 10, P.coral);
      D.box(c, 960, -262, 300, 200, 10, P.white); D.disc(c, 1190, -206, 24, P.yellow); D.poly(c, [[980, -82], [1060, -190], [1124, -124], [1160, -160], [1240, -82]], P.mint);
      D.box(c, -110, 110, 150, 190, 8, P.white); D.disc(c, -35, 190, 36, P.coral); D.box(c, -80, 250, 90, 10, 0, P.ink, 0);
      D.disc(c, 1716, 470, 38, P.mint, 7, 96); D.disc(c, 1668, 520, 30, P.mint, 7, 70); D.disc(c, 1764, 524, 30, P.mint, 7, 70); D.box(c, 1664, 580, 104, 110, 12, P.yellow);
      D.poly(c, [[244, 590], [336, 590], [324, 690], [256, 690]], P.grey);
      D.box(c, 1160, 36, 320, 206, 12, P.white);
      c.save(); c.beginPath(); c.roundRect(1160, 36, 320, 206, 12); c.clip(); c.fillStyle = P.coral; c.fillRect(1160, 36, 320, 54); c.fillStyle = P.ink; c.fillRect(1160, 87, 320, 6); c.restore();
      D.box(c, 1160, 36, 320, 206, 12, null);
      c.fillStyle = P.white; c.font = wk.vg.font('Noto Sans SC', 28, '700'); c.textBaseline = 'alphabetic'; c.fillText('本周 · 每天一次', 1182, 74);
      for (let i = 0; i < 7; i++) {
        const x = 1182 + i * 40, k = wk.ease.cubicOut(wk.stagger(fin, i, 7, 0, 1, 0.5));
        D.box(c, x, 132, 32, 32, 6, k > 0 ? D.blend(P.white, P.mint, k) : P.white, 4);
        if (k > 0) { c.strokeStyle = P.ink; c.lineWidth = 6; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(x + 7, 148); c.lineTo(x + 7 + 7 * Math.min(1, k * 2), 148 + 8 * Math.min(1, k * 2)); if (k > 0.5) c.lineTo(x + 14 + 12 * (k * 2 - 1), 156 - 16 * (k * 2 - 1)); c.stroke(); }
        c.fillStyle = P.grey; c.fillRect(x + 4, 180, 24, 6);
      }
      c.fillStyle = P.grey; c.fillRect(1182, 204, 180, 8);
      // 桌下：理好的线、插线板、抽屉柜、桌腿
      D.wire(c, [[850, 484], [850, 652]], P.screen, 18, false); D.box(c, 826, 540, 48, 18, 5, P.white, 5); D.box(c, 760, 650, 180, 36, 10, P.white);
      D.box(c, 170, 484, 40, 206, 4, P.woodDark);
      D.box(c, 1180, 484, 340, 206, 8, P.wood); c.fillStyle = P.ink; c.fillRect(1180, 584, 340, 6); D.box(c, 1310, 524, 80, 16, 8, P.white, 5); D.box(c, 1310, 626, 80, 16, 8, P.white, 5);
      // 桌上：台灯、笔筒与一支笔、杯子、显示器、文件架、盆栽
      D.wire(c, [[290, 426], [272, 286], [384, 206]], P.ink, 12, false);
      D.poly(c, [[352, 176], [426, 164], [444, 236], [374, 258]], P.yellow);
      D.box(c, 230, 424, 120, 18, 9, P.ink, 0);
      c.save(); c.translate(482, 380); c.rotate(-0.16); D.box(c, -8, -92, 16, 100, 7, P.blue, 5); c.restore();
      D.box(c, 450, 362, 70, 80, 10, P.white); c.fillStyle = P.mint; c.fillRect(454, 388, 62, 20);
      D.box(c, 830, 400, 40, 30, 0, P.grey); D.box(c, 770, 426, 160, 16, 8, P.grey);
      D.box(c, 640, 146, 420, 256, 16, P.screen); D.box(c, 660, 166, 380, 216, 6, '#DCE6FF', 0);
      c.fillStyle = P.blue; c.fillRect(684, 190, 150, 18); c.fillStyle = P.white; c.fillRect(684, 226, 332, 60); c.fillStyle = '#A9BEFF'; c.fillRect(684, 302, 220, 14); c.fillRect(684, 330, 160, 14);
      D.box(c, 1084, 268, 20, 174, 5, P.grey);
      [P.coral, P.yellow, P.mint, P.blue].forEach((col, i) => D.box(c, 1106 + i * 30, 280 + (i % 2) * 10, 28, 146 - (i % 2) * 10, 4, col));
      D.box(c, 1078, 424, 176, 18, 6, P.grey);
      D.disc(c, 1372, 340, 30, P.mint, 7, 52); D.disc(c, 1340, 356, 24, P.mint, 7, 40); D.disc(c, 1406, 358, 24, P.mint, 7, 40);
      D.box(c, 1338, 376, 70, 66, 10, P.coral);
      // 桌板
      D.box(c, 120, 440, 1460, 46, 8, P.wood);
      // 杂物：纸团、便签、杯渍、碎屑——抹布擦过就没了
      const junk = (x, draw) => { const al = gone(x); if (al > 0) { c.save(); c.globalAlpha *= al; draw(); c.restore(); } };
      [[590, 24], [990, 28], [1290, 22]].forEach(([x, rr]) => junk(x, () => { D.disc(c, x, 440 - rr, rr, P.white); c.strokeStyle = P.ink; c.lineWidth = 4; c.beginPath(); c.moveTo(x - rr * 0.5, 440 - rr * 1.2); c.lineTo(x, 440 - rr * 0.7); c.lineTo(x + rr * 0.4, 440 - rr * 1.3); c.stroke(); }));
      [[700, P.yellow, -0.2], [948, P.coral, 0.15], [420, P.yellow, 0.1]].forEach(([x, col, rot]) => junk(x, () => { c.save(); c.translate(x, 428); c.rotate(rot); D.box(c, -24, -24, 48, 48, 3, col, 5); c.restore(); }));
      junk(560, () => { c.strokeStyle = P.woodDark; c.lineWidth = 6; c.beginPath(); c.ellipse(548, 452, 34, 8, 0, 0, Math.PI * 2); c.stroke(); });
      [330, 640, 760, 1040, 1170, 1440].forEach((x, i) => junk(x, () => D.disc(c, x, 434 - (i % 2) * 2, 6, P.woodDark, 0)));
      // 抹布
      const ca = wk.seg(a, 0, 0.06);
      if (ca > 0) { c.save(); c.globalAlpha *= ca; c.translate(cx, 420 + Math.sin(wipe * 26) * 5); c.rotate(Math.sin(wipe * 26) * 0.06 * (wipe < 1 ? 1 : 0)); D.box(c, -64, -24, 128, 46, 14, P.mint); c.strokeStyle = P.ink; c.lineWidth = 5; c.beginPath(); c.moveTo(-34, -8); c.lineTo(30, -8); c.moveTo(-34, 6); c.lineTo(10, 6); c.stroke(); c.restore(); }
      const sp = wk.seg(a, 0.8, 1);
      D.sparkle(c, 560, 380, 40, wk.seg(sp, 0, 0.6)); D.sparkle(c, 580, 100, 30, wk.seg(sp, 0.2, 0.8), P.white); D.sparkle(c, 1210, 392, 26, wk.seg(sp, 0.4, 1), P.yellow);
    });
  }
  const ART = [cables, files, pens, desk];

  wk.film = {
    ITEMS,
    /**
     * st: { i 第几条（0 起）, k 换入这一条的进度 0..1, txt 标题与说明进场, a 插画动作 0..1,
     *       end 收尾放大 0..1, fin 收尾文字与打钩 0..1, dots 顶部圆点进场 }
     */
    scene(ctx, s, st) {
      const L = D.layouts(s), i = st.i, cur = ITEMS[i], prev = ITEMS[i - 1], k = st.k ?? 1, ke = st.end ?? 0, a = st.a ?? 0, fin = st.fin ?? 0;
      const T = ke > 0 ? D.shuffle(s, L[cur.layout], L.E, ke) : D.shuffle(s, prev ? L[prev.layout] : D.closed(L.A), L[cur.layout], k, cur.wrap);
      const words = (c, r, it, o) => D.text(c, s, r, { title: it.title, body: it.body, accent: it.color, ...o });
      D.frame(ctx, s);
      for (const t of T.text) D.cell(ctx, s, t.r, P.ink, (c, r) => {
        if (t.which === 'old') return words(c, r, prev, {});
        if (t.which === 'mix' && prev && k < 0.3) words(c, r, prev, { alpha: 1 - wk.seg(k, 0, 0.25) });
        words(c, r, cur, { k: st.txt ?? 1, alpha: 1 - wk.seg(ke, 0, 0.3) });
        if (ke > 0) words(c, r, { title: '每天清一次桌面', body: '四个小办法，今天就从第 1 个开始。', color: cur.color }, { k: fin });
      });
      for (const t of T.art) D.cell(ctx, s, t.r, P.paper, (c, r) => {
        // 换插画：旧的先褪成纸色，格子空着滑到位，新的再显出来（格子移动时里面不带画，帧差小）
        const old = t.which === 'old' || (t.which === 'mix' && prev && k < 0.24), veil = ke > 0 ? 0.8 * Math.min(wk.seg(ke, 0, 0.18), 1 - wk.seg(ke, 0.8, 1)) : old ? wk.seg(k, 0, 0.22) : 1 - wk.seg(k, 0.78, 1);
        if (veil < 1) (old ? ART[i - 1] : ART[i])(c, s, r, old ? 1 : a, old ? 0 : fin);
        if (veil > 0) { c.fillStyle = wk.c2d.rgba(P.paper, veil); c.fillRect(r.x, r.y, r.w, r.h); }
        D.tag(c, s, r);
      });
      for (const t of T.num) {
        const it = t.which === 'old' ? prev : cur, roll = t.which === 'mix' && prev;
        D.cell(ctx, s, t.r, roll ? D.blend(prev.color, cur.color, wk.seg(k, 0.15, 0.75)) : it.color, (c, r) => D.digit(c, s, r, { to: it.n, from: roll ? prev.n : undefined, k: wk.seg(k, 0.15, 0.9), label: 'NO.', foot: '书桌整洁小办法' }));
      }
      D.dots(ctx, s, { n: 4, at: prev ? i - 1 + wk.seg(k, 0.2, 0.8) : 0, colors: ITEMS.map((x) => x.color), k: st.dots ?? 1 });
    },
  };
})();
