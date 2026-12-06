// s02 —— 车窗、礼帽人影、电话、色条、字幕条、光圈
wk.shot({
  render(ctx, t, s) {
    const S = wk.spy, P = S.palette, u = s.u, W = s.W, H = s.H;
    S.bg(ctx, s, P.red);
    S.rule(ctx, 0, 0.055 * H, W, 0.055 * H, 5 * u, P.black);
    S.rule(ctx, W, 0.085 * H, 0, 0.085 * H, 3 * u, P.black);
    // 车厢滑入后缓缓左移；两根立柱先后从右往左掠过
    const slide = (1 - wk.seg(t, 0, 1.7, 'sineInOut')) * 1.35 * W - t * 20 * u;
    const post1 = W * (1.2 - 1.5 * wk.seg(t, 1.5, 2.3)), post2 = W * (1.2 - 1.5 * wk.seg(t, 2.4, 3.15));
    ctx.fillStyle = P.black;
    ctx.fillRect(slide - 0.3 * W, 0.14 * H, 1.8 * W, 0.67 * H);
    S.rule(ctx, slide - 0.3 * W, 0.75 * H, slide + 1.5 * W, 0.75 * H, 9 * u, P.cream);
    const wy = 0.23 * H, wh = 0.43 * H, ww = 0.3 * W, floor = wy + wh;
    // 左窗：小桌上的电话
    S.pane(ctx, slide + 0.02 * W, wy, ww, wh, P.cream, 1, (c) => {
      c.fillStyle = P.black;
      c.fillRect(slide, floor - 0.05 * H, 0.4 * W, 0.06 * H);
      S.phone(c, slide + 0.17 * W, floor - 0.05 * H, 0.15 * W, P.black, P.cream);
    });
    // 中窗：戴礼帽的人——第二根立柱掠过之后，窗里空了
    S.pane(ctx, slide + 0.36 * W, wy, ww, wh, P.cream, 2, (c) => {
      c.beginPath(); c.rect(0, 0, post2, H); c.clip();
      S.figure(c, { x: slide + 0.51 * W, y: floor + 0.6 * H, h: 0.94 * H, color: P.black, lean: 0.03 });
    });
    // 右窗：第一根立柱掠过之后，多出一个红色的人影
    S.pane(ctx, slide + 0.7 * W, wy, ww, wh, P.cream, 3, (c) => {
      c.beginPath(); c.rect(post1, 0, 2 * W, H); c.clip();
      S.figure(c, { x: slide + 0.83 * W, y: floor + 0.62 * H, h: 0.9 * H, color: P.red, lean: -0.05, seed: 5 });
    });
    for (const [x, seed] of [[post1, 41], [post2, 43]]) S.strip(ctx, { x, y: H / 2, angle: Math.PI / 2, len: 1.1 * H, w: 0.13 * W, color: P.black, seed, rough: 3 * u });
    S.credit(ctx, s, { x: 0.4 * W, y: 0.905 * H, w: 0.62 * W, h: 104 * u, from: 'right', k: wk.seg(t, 0.9, 1.5), out: wk.seg(t, 2.9, 3.4), color: P.cream, ink: P.black, accent: P.red, label: '主演', text: '戴礼帽的人' });
    // 光圈向空了的车窗收拢；合上时只剩一点红（下一镜从这一点打开）
    const ki = wk.seg(t, 3.05, 3.9);
    if (ki > 0) S.iris(ctx, s, { x: wk.lerp(slide + 0.51 * W, 0.57 * W, ki), y: wk.lerp(wy + wh / 2, 0.5 * H, ki), r: 0.68 * W * Math.sqrt(1 - ki) });
    S.disc(ctx, 0.57 * W, 0.5 * H, 30 * u * wk.seg(t, 3.3, 3.8, 'cubicOut'), P.red, 9);
    S.finish(ctx, s);
  },
});
