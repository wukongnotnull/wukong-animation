// s04 —— 色条、窄体字、分割线、钥匙孔、礼帽人影、瞄准环
wk.shot({
  render(ctx, t, s) {
    const S = wk.spy, P = S.palette, u = s.u, W = s.W, H = s.H, A = -0.06;
    const k = wk.seg(t, s.cueIn('片名'), s.cueOut('片名'));
    S.bg(ctx, s, P.black);
    ctx.save();
    ctx.translate(0.5 * W, 0.5 * H);
    ctx.rotate(A);
    // 红色主条一下划过，片名四个字被上下交错退开的红块露出来
    const bh = 440 * u, size = 350 * u, cw = size * 1.06 * 0.7, x0 = -0.43 * W;
    S.rule(ctx, -0.7 * W, 0, 0.7 * W, 0, 10 * u, P.red);
    S.strip(ctx, { x: 0, y: 0, len: 1.4 * W, w: bh, color: P.red, a: 0, b: wk.seg(k, 0, 0.35, 'cubicOut'), seed: 31, rough: 3 * u });
    S.type(ctx, '午夜列车', { x: x0, y: size * 0.36, size, squeeze: 0.7, tracking: 0.06, color: P.cream });
    ctx.fillStyle = P.red;
    for (let i = 0; i < 4; i++) {
      const e = 1 - wk.ease.cubicInOut(wk.stagger(k, i, 4, 0.3, 1, 0.5)), h = (bh - 6 * u) * e;
      ctx.fillRect(x0 + i * cw - 4 * u, i % 2 ? bh / 2 - 3 * u - h : -bh / 2 + 3 * u, cw + 8 * u, h);
    }
    if (k < 0.35) { ctx.fillStyle = P.black; const x = -0.7 * W + 1.4 * W * wk.seg(k, 0, 0.35, 'cubicOut'); ctx.fillRect(x, -bh, 1.4 * W, bh - 6 * u); ctx.fillRect(x, 6 * u, 1.4 * W, bh); }
    S.rule(ctx, -0.7 * W, -bh / 2 - 34 * u, 0.7 * W, -bh / 2 - 34 * u, 6 * u, P.cream, 0, wk.seg(t, 1.2, 1.9, 'cubicOut'));
    S.rule(ctx, 0.7 * W, bh / 2 + 34 * u, -0.7 * W, bh / 2 + 34 * u, 6 * u, P.cream, 0, wk.seg(t, 1.3, 2.0, 'cubicOut'));
    wk.vg.reveal(ctx, { x: x0, y: bh / 2 + 60 * u, w: 0.6 * W, h: 90 * u }, wk.seg(t, 1.6, 2.3, 'cubicOut'), 'right', (c) => S.type(c, 'MIDNIGHT TRAIN', { x: x0, y: bh / 2 + 122 * u, size: 58 * u, family: 'Inter', weight: '800', squeeze: 0.86, tracking: 0.42, color: P.cream }));
    wk.vg.reveal(ctx, { x: x0, y: -bh / 2 - 130 * u, w: 0.6 * W, h: 80 * u }, wk.seg(t, 1.8, 2.5, 'cubicOut'), 'right', (c) => S.type(c, '子夜影业　一部并不存在的影片', { x: x0, y: -bh / 2 - 70 * u, size: 40 * u, weight: '700', squeeze: 0.86, tracking: 0.3, color: P.red }));
    ctx.restore();
    // 钥匙孔自下而上露出，里面站着那个人；瞄准环收拢定住
    const kx = 0.835 * W, ky = 0.84 * H, kh = 0.66 * H;
    wk.vg.reveal(ctx, { x: kx - kh, y: ky - kh, w: kh * 2, h: kh }, wk.seg(t, 1.3, 2.1, 'cubicInOut'), 'up', (c) => {
      S.keyhole(c, kx, ky, kh, P.cream);
      S.figure(c, { x: kx, y: ky - 0.02 * kh, h: 0.5 * kh, color: P.black, lean: 0.02 });
    });
    S.scope(ctx, kx, ky - 0.68 * kh, 0.27 * kh, P.black, wk.seg(t, 2.0, 2.9), u);
    S.finish(ctx, s);
  },
});
