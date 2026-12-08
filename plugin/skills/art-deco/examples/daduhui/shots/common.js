// 《大都会之夜》四幅：扇形日出 → 阶梯高楼 → 拱门与喷泉 → 剧院铭牌（剧院为虚构）。
// 每幅是一个画面函数（按全片时间 gt 画），坐标是 1920×1080 的设计像素，严格以 x = 960 为中线对称。
// 镜头之间用「扇形揭开」：新一幅的镜头先把上一幅接着画完，再让新画面从底边中点张开的扇里出现。
(function () {
  const D = wk.deco, K = D.palette;
  const CX = 960;

  // 取景：设计坐标 → 画面。竖版按画高放大、以中线为中心裁切（STYLE.md「画幅重排规则」）。
  function stage(ctx, s, v, draw) {
    const tall = s.orientation === 'portrait', sc = tall ? s.H / 1080 : s.W / 1920;
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(sc * v.zoom, sc * v.zoom);
    ctx.translate(-v.cx, -v.cy);
    draw(tall);
    ctx.restore();
  }

  // 四角的星：四个尖的金星，从无到有张开
  function star(ctx, x, y, r, k) {
    if (k <= 0) return;
    const e = wk.ease.cubicOut(k);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = D.metal(ctx, -r, -r, 2 * r, 2 * r);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2, rr = (i % 2 ? r * 0.18 : r) * e;
      i ? ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // 阶梯底座：几级对称的台阶外廓，从中间向两侧画出
  function plinth(ctx, y, widths, h, k) {
    widths.forEach((w, i) => {
      const yy = y + i * h;
      D.mirrorLine(ctx, [[CX - w / 2, yy + h], [CX - w / 2, yy], [CX, yy], [CX + w / 2, yy], [CX + w / 2, yy + h]], { w: i ? 1.8 : 2.6, progress: wk.seg(k, i * 0.15, 0.7 + i * 0.15, 'sineInOut') });
    });
  }

  wk.film = {
    /** 第一幅：金线画出扇形日出（全景）。 */
    sunrise(ctx, s, gt) {
      const sweep = wk.seg(gt, 2.9, 3.8, 'sineInOut');
      stage(ctx, s, { cx: CX, cy: 540, zoom: wk.lerp(1, 1.02, wk.seg(gt, 0, 4.5, 'sineInOut')) }, () => {
        D.pinstripes(ctx, { x: 150, y: 110, w: 1620, h: 790, gap: 24, progress: wk.seg(gt, 0.5, 2.2) });
        D.rays(ctx, { x: CX, y: 900, r0: 700, r1: 1150, n: 34, progress: wk.seg(gt, 1.4, 3.0) });
        D.fan(ctx, { x: CX, y: 900, r0: 120, r1: 600, n: 15, open: wk.seg(gt, 0.9, 2.8), rings: 3, sweep });
        D.mirrorLine(ctx, [[110, 900], [CX, 900], [1810, 900]], { w: 3, progress: wk.seg(gt, 0.3, 1.3, 'sineInOut') });
        D.mirrorLine(ctx, [[160, 912], [CX, 912], [1760, 912]], { w: 1.4, progress: wk.seg(gt, 0.45, 1.45, 'sineInOut') });
        plinth(ctx, 930, [1000, 820, 640], 30, wk.seg(gt, 1.0, 2.2));
        D.chevron(ctx, { x: 680, y: 994, w: 560, h: 26, n: 14, rows: 1, progress: wk.seg(gt, 1.8, 2.8), w0: 1.6 });
        star(ctx, 430, 250, 34, wk.seg(gt, 2.5, 3.1));
        star(ctx, 1490, 250, 34, wk.seg(gt, 2.5, 3.1));
        star(ctx, 300, 420, 18, wk.seg(gt, 2.7, 3.3));
        star(ctx, 1620, 420, 18, wk.seg(gt, 2.7, 3.3));
        D.frame(ctx, { x: 50, y: 46, w: 1820, h: 988, step: 26, progress: wk.seg(gt, 0.2, 1.8) });
      });
    },
    /** 第二幅：阶梯高楼逐层升起（中景）。 */
    skyline(ctx, s, gt) {
      const t = gt - 4, sweep = wk.seg(t, 3.1, 3.9, 'sineInOut');
      stage(ctx, s, { cx: CX, cy: wk.lerp(650, 620, wk.seg(t, 0, 4, 'sineInOut')), zoom: 1.2 }, () => {
        D.rays(ctx, { x: CX, y: 1010, r0: 640, r1: 1500, n: 26, progress: wk.seg(t, 0.4, 1.8) });
        for (const sd of [-1, 1]) D.tower(ctx, { x: CX + sd * 300, base: 1000, tiers: [[200, 260], [140, 170], [90, 120]], rise: wk.seg(t, 0.5, 2.0), lit: 0.2, seed: 5, crown: false, spire: 50, sweep });
        for (const sd of [-1, 1]) D.tower(ctx, { x: CX + sd * 590, base: 1000, tiers: [[300, 250], [220, 190], [140, 140]], rise: wk.seg(t, 0.8, 2.6), lit: 0.4, seed: 7, spire: 80, sweep });
        D.tower(ctx, { x: CX, base: 1000, tiers: [[480, 220], [370, 180], [270, 150], [170, 120]], rise: wk.seg(t, 1.1, 3.1), lit: 0.5, seed: 9, spire: 110, sweep });
        ctx.fillStyle = K.ink;
        ctx.fillRect(-600, 1000, 3120, 400);
        D.mirrorLine(ctx, [[-200, 1000], [CX, 1000], [2120, 1000]], { w: 3 });
        D.chevron(ctx, { x: 120, y: 1014, w: 1680, h: 34, n: 40, rows: 1, progress: wk.seg(t, 0.2, 1.6), w0: 1.8 });
      });
    },
    /** 第三幅：拱门与喷泉的细部（特写）。 */
    archway(ctx, s, gt) {
      const t = gt - 8, sweep = wk.seg(t, 2.3, 3.1, 'sineInOut');
      stage(ctx, s, { cx: CX, cy: 560, zoom: wk.lerp(1, 1.03, wk.seg(t, 0, 3.5, 'sineInOut')) }, () => {
        const inner = D.archPts(CX, 1040, 1300, 980, 4, 26);
        ctx.save();
        ctx.beginPath(); inner.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.clip();
        ctx.fillStyle = K.deep; ctx.fillRect(0, 0, 1920, 1080);
        D.rays(ctx, { x: CX, y: 560, r0: 150, r1: 900, n: 40, a0: Math.PI, a1: Math.PI * 2, progress: wk.seg(t, 0.4, 1.8) });
        D.pinstripes(ctx, { x: 340, y: 600, w: 1240, h: 330, gap: 20, progress: wk.seg(t, 0.2, 1.4) });
        ctx.fillStyle = K.ink; ctx.fillRect(0, 920, 1920, 200);
        D.scallop(ctx, { x: 360, y: 950, w: 1200, rows: 4, r: 34, progress: wk.seg(t, 0.3, 1.9) });
        D.fountain(ctx, { x: CX, y: 930, size: 300, t: gt, k: wk.seg(t, 0.8, 1.9, 'sineOut'), sweep });
        ctx.restore();
        D.arch(ctx, { x: CX, base: 1040, w: 1300, h: 980, steps: 4, progress: wk.seg(t, 0.1, 1.6), sweep });
        D.fan(ctx, { x: CX, y: 104, r0: 16, r1: 54, n: 7, open: wk.seg(t, 1.2, 2.0), rings: 1, sweep });
        for (const sd of [-1, 1]) {
          const x = sd < 0 ? 150 : 1650;
          D.chevronColumn(ctx, { x, y: 120, w: 120, h: 900, n: 15, progress: wk.seg(t, 0.4, 2.2) });
          D.line(ctx, [[x - 12, 1030], [x - 12, 110]], { w: 2.2, progress: wk.seg(t, 0.2, 1.2) });
          D.line(ctx, [[x + 132, 1030], [x + 132, 110]], { w: 2.2, progress: wk.seg(t, 0.2, 1.2) });
        }
      });
    },
    /** 第四幅：剧院铭牌定版（全景）。 */
    marquee(ctx, s, gt) {
      const t = gt - 11.5, sweep = wk.seg(t, 2.0, 2.7, 'sineInOut');
      stage(ctx, s, { cx: CX, cy: 540, zoom: 1 }, (tall) => {
        D.rays(ctx, { x: CX, y: 560, r0: 420, r1: 1250, n: 52, a0: -Math.PI / 2 - Math.PI, a1: Math.PI / 2, progress: wk.seg(t, 0.2, 1.6) });
        for (const sd of [-1, 1]) D.tower(ctx, { x: CX + sd * 700, base: 1000, tiers: [[220, 300], [160, 200], [100, 140]], rise: wk.seg(t, 0.3, 1.5), lit: 0.35, seed: 11, spire: 70 });
        ctx.fillStyle = K.ink; ctx.fillRect(-600, 1000, 3120, 400);
        D.mirrorLine(ctx, [[110, 1000], [CX, 1000], [1810, 1000]], { w: 3, progress: wk.seg(t, 0.2, 1.0) });
        D.scallop(ctx, { x: 200, y: 1032, w: 1520, rows: 1, r: 26, progress: wk.seg(t, 0.6, 1.8), w0: 1.6 });
        const pw = tall ? 820 : 1040;
        D.plate(ctx, { x: CX, y: 560, w: pw, h: 380, progress: wk.seg(t, 0.1, 1.5), sweep });
        D.title(ctx, '大都会之夜', { x: CX, y: 540, size: tall ? 120 : 150, narrow: 0.6, track: 0.55, progress: wk.seg(t, 0.9, 1.9), sweep });
        D.title(ctx, 'A NIGHT AT THE GOLDEN FAN', { x: CX, y: 660, size: 26, narrow: 1, track: 0.3, family: 'Inter', weight: '500', color: K.ivory, order: 'ltr', progress: wk.seg(t, 1.5, 2.2) });
        const ko = wk.seg(t, 1.7, 2.3, 'sineInOut');
        D.mirrorLine(ctx, [[CX - 470, 660], [CX - 455, 660], [CX - 440, 660]], { w: 1.6, progress: ko });
        D.mirrorLine(ctx, [[CX + 440, 660], [CX + 455, 660], [CX + 470, 660]], { w: 1.6, progress: ko });
        D.mirrorLine(ctx, [[CX - 360, 612], [CX, 612], [CX + 360, 612]], { w: 1.2, progress: ko, color: K.dark });
        D.frame(ctx, { x: 50, y: 46, w: 1820, h: 988, step: 26, progress: wk.seg(t, 0, 1.2) });
      });
    },
  };
})();
