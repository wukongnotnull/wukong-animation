// 《月下归舟》四幅：未亮的草叶 → 灯亮、层层山水 → 横移看视差、小船过桥 → 月亮变亮、归鸟、片名。
// 每幅是一个画面函数（按全片时间 gt 画），坐标是 1920×1080 的设计像素；灯箱窗口 x 260–1660、y 140–900。
// 山、屋、桥、船都是原创的剪纸图形。镜头之间用「前景划过」。
(function () {
  const L = wk.lantern;
  const scene = () => L.scene({ seed: 3 });

  // 取景：设计坐标 → 画面。竖版按画高放大、以取景中心裁切，横移的距离减半（STYLE.md「画幅重排规则」）。
  function stage(ctx, s, v, draw) {
    const tall = s.orientation === 'portrait', sc = tall ? s.H / 1080 : s.W / 1920;
    ctx.save();
    ctx.translate(s.W / 2, s.H / 2);
    ctx.scale(sc * v.zoom, sc * v.zoom);
    ctx.translate(-v.cx, -v.cy);
    draw(tall);
    ctx.restore();
  }

  wk.film = {
    /** 第一幅：灯未亮，最前一层的草叶（特写）。 */
    dark(ctx, s, gt) {
      const t = gt, on = wk.seg(t, 0.6, 3.5, 'sineInOut');
      const lamp = L.flicker(0.2 + 0.4 * on, gt, 0.6 + 2 * on);
      stage(ctx, s, { cx: 560, cy: 790, zoom: wk.lerp(3.0, 3.15, wk.seg(t, 0, 3.5, 'sineInOut')) }, () => {
        L.room(ctx, s, { lamp });
        L.box(ctx, s, scene(), { lamp, reveal: 0.3 + 0.1 * on, t: gt, focus: 1, dof: 3, boat: 0, windows: 0 });
      });
    },
    /** 第二幅：灯亮，层层山水由后往前显现（全景）。 */
    lightup(ctx, s, gt) {
      const t = gt - 3.5, lamp = L.flicker(wk.lerp(0.55, 1, wk.seg(t, 0.3, 2.6, 'sineInOut')), gt);
      stage(ctx, s, { cx: 960, cy: 548, zoom: wk.lerp(1.0, 1.05, wk.seg(t, 0, 4, 'sineInOut')) }, () => {
        L.room(ctx, s, { lamp });
        L.box(ctx, s, scene(), { lamp, reveal: wk.lerp(0.4, 1, wk.seg(t, 0.2, 3.0)), t: gt, boat: 0, windows: wk.seg(t, 2.3, 3.2), focus: 0.6, dof: 1.2 });
      });
    },
    /** 第三幅：镜头横移，层间视差，小船穿过桥下（中景）。 */
    pan(ctx, s, gt) {
      const t = gt - 7.5, k = wk.seg(t, 0, 4, 'sineInOut'), cx = wk.lerp(760, 1180, k), lamp = L.flicker(1, gt);
      stage(ctx, s, { cx, cy: 640, zoom: 1.55 }, (tall) => {
        L.room(ctx, s, { lamp });
        L.box(ctx, s, scene(), { lamp, cam: (cx - 960) * (tall ? 0.5 : 1), t: gt, boat: wk.lerp(0.02, 0.86, wk.seg(t, 0, 4)), focus: 0.6, dof: 1.6 });
      });
    },
    /** 第四幅：月亮那一层慢慢变亮，归鸟飞过，片名（全景）。 */
    moonrise(ctx, s, gt) {
      const t = gt - 11.5, lamp = L.flicker(wk.lerp(1, 1.08, wk.seg(t, 0.3, 2.2)), gt);
      stage(ctx, s, { cx: 960, cy: wk.lerp(560, 550, wk.seg(t, 0, 3, 'sineInOut')), zoom: wk.lerp(1.06, 1.0, wk.seg(t, 0, 3, 'sineInOut')) }, () => {
        L.room(ctx, s, { lamp });
        L.box(ctx, s, scene(), { lamp, t: gt, boat: 0.86, moon: wk.seg(t, 0.3, 2.2, 'sineInOut'), birds: wk.seg(t, 0.2, 3.0), title: wk.seg(t, 1.6, 2.6), titleText: '月下归舟', focus: 0.6, dof: 1.2 });
      });
    },
  };
})();
