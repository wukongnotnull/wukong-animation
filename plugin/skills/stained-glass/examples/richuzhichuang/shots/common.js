// 《日出之窗》四幅：暗中的线稿 → 一块块点亮 → 琥珀玻璃的特写 → 地上的彩色光斑。
// 每幅是一个画面函数（按全片时间 gt 画），坐标是 1920×1080 的设计像素；窗心在 (960, 430)，玻璃半径 400，墙脚在 y = 900。
// 圆花窗的图案（太阳、八瓣花、飞鸟与枝叶、圆片）为原创几何组合。镜头之间用「叠化」。
(function () {
  const G = wk.stained;
  const WX = 960, WY = 430;
  const rose = () => G.rose({ seed: 7 });

  // 取景：设计坐标 → 画面。竖版按画宽放大、取景中心下移，让窗在上、地面光斑在下（STYLE.md「画幅重排规则」）。
  function stage(ctx, s, v, draw) {
    const tall = s.orientation === 'portrait', sc = tall ? s.W / 1080 : s.W / 1920;
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(sc * v.zoom, sc * v.zoom);
    ctx.translate(-v.cx, -(v.cy + (tall ? (v.tallDy ?? 0) : 0)));
    draw(tall);
    ctx.restore();
  }

  wk.film = {
    /** 第一幅：暗中只见铅条线稿（全景）。 */
    dark(ctx, s, gt) {
      const t = gt, dawn = 0.25 + 0.45 * wk.seg(t, 1.2, 4.2, 'sineInOut');
      stage(ctx, s, { cx: WX, cy: 520, zoom: wk.lerp(0.84, 0.86, wk.seg(t, 0, 4, 'sineInOut')), tallDy: 120 }, () => {
        G.room(ctx, s, { ambient: 0.1 });
        G.spill(ctx, { x: WX, y: WY, amount: dawn * 0.35, color: G.palette.dawn });
        G.window(ctx, s, rose(), { x: WX, y: WY, lead: wk.seg(t, 0.3, 3.3), trace: 1, lit: 0, sun: 0, dawn, ambient: 0.1 });
      });
    },
    /** 第二幅：玻璃从中心向外一块块亮起（中景）。 */
    lighting(ctx, s, gt) {
      const t = gt - 4, lit = wk.seg(t, 0.6, 3.4), k = wk.ease.sineInOut(wk.seg(t, 0.6, 3.6));
      stage(ctx, s, { cx: WX, cy: WY, zoom: wk.lerp(1.42, 1.5, wk.seg(t, 0, 4, 'sineInOut')) }, () => {
        G.room(ctx, s, { ambient: 0.1 + 0.08 * k });
        G.spill(ctx, { x: WX, y: WY, amount: 0.25 + 0.45 * k, color: k < 0.5 ? G.palette.dawn : G.palette.sun });
        G.window(ctx, s, rose(), { x: WX, y: WY, lead: 1, trace: 1 - k, lit, sun: 1, az: -2.3, dawn: 0.7 * (1 - k), ambient: 0.1 + 0.08 * k, glow: 0.32 * k });
      });
    },
    /** 第三幅：琥珀色太阳玻璃的特写，光带扫过（特写）。 */
    closeup(ctx, s, gt) {
      const t = gt - 8;
      stage(ctx, s, { cx: WX - 20, cy: WY - 36, zoom: wk.lerp(6.0, 6.4, wk.seg(t, 0, 3.5, 'sineInOut')) }, () => {
        G.room(ctx, s, { ambient: 0.26 });
        G.window(ctx, s, rose(), { x: WX, y: WY, lit: 1, sun: 1, az: -2.3, sweep: wk.lerp(-0.55, 0.25, wk.seg(t, 0.4, 3.3, 'sineInOut')), sweepW: 0.1, ambient: 0.26, glow: 0.22, glowR: 34, detail: true });
      });
    },
    /** 第四幅：拉回，阳光移动，地上的彩色光斑缓缓挪动（全景）。 */
    sunrise(ctx, s, gt) {
      const t = gt - 11.5, mv = wk.seg(t, 0, 3.0, 'sineInOut'), az = wk.lerp(-2.55, -2.0, mv);
      const m = rose(), cx = WX + wk.lerp(-170, 40, mv), cy = 1185, sun = wk.lerp(0.9, 1.05, mv);
      stage(ctx, s, { cx: WX, cy: wk.lerp(640, 680, mv), zoom: wk.lerp(0.74, 0.69, mv), tallDy: 160 }, () => {
        G.room(ctx, s, { ambient: 0.2 });
        G.spill(ctx, { x: WX, y: WY, amount: 0.9 * sun });
        G.cast(ctx, s, m, { x: cx, y: cy, w: 900, h: 290, skew: wk.lerp(0.5, -0.1, mv), alpha: 0.62 * sun, lit: 1, sun, az, shaft: sun, from: [WX, WY, 400], t, blur: 3 });
        G.dust(ctx, { from: [WX, WY, 400], x: cx, y: cy, w: 900, t: gt, amount: 0.8, n: 80 });
        G.window(ctx, s, m, { x: WX, y: WY, lit: 1, sun, az, ambient: 0.2, glow: 0.34 });
      });
      // 片名：画在画面坐标里，左下角（竖版居中、在光斑下方）
      const tall = s.orientation === 'portrait', u = s.u;
      G.title(ctx, '日出之窗', { x: tall ? s.W / 2 : 0.055 * s.W, y: tall ? 0.86 * s.H : 0.83 * s.H, size: 68 * u, track: 0.3, align: tall ? 'center' : 'left', progress: wk.seg(t, 1.2, 2.3) });
      G.title(ctx, 'A WINDOW AT SUNRISE', { x: tall ? s.W / 2 : 0.057 * s.W, y: tall ? 0.86 * s.H + 70 * u : 0.83 * s.H + 66 * u, size: 22 * u, track: 0.35, family: 'Inter', weight: '500', align: tall ? 'center' : 'left', color: G.palette.pale, progress: wk.seg(t, 1.6, 2.6) });
    },
  };
})();
