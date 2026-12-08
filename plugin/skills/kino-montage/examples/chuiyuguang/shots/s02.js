// s02 —— 曝光天空、光束、锤、铁砧、扳手、火花、叠印、胶片后期
wk.shot({
  render(ctx, t, s) {
    const K = wk.kino, P = K.palette, u = s.u, W = s.W, H = s.H;
    K.begin(ctx, s);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.rotate(0.06);
    ctx.translate(-W / 2, -H / 2);
    // 暗的锻间，一道「\」向的强光斜穿画面
    K.sky(ctx, s, { x: 0.55, y: 0.6, light: P.grey, dark: P.black, reach: 0.7, seed: 8 });
    ctx.fillStyle = P.white;
    ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.moveTo(0.05 * W, -0.1 * H); ctx.lineTo(0.42 * W, -0.1 * H); ctx.lineTo(1.08 * W, 1.1 * H); ctx.lineTo(0.62 * W, 1.1 * H); ctx.fill();
    ctx.globalAlpha = 1;
    // 铁砧与「\」向斜放的红热钢坯
    const ax = 0.47 * W, ay = 0.66 * H;
    K.anvil(ctx, { x: ax, y: ay, w: 760 * u, color: P.black, rim: P.silver });
    K.wrench(ctx, { x: 0.84 * W, y: 0.9 * H, len: 420 * u, angle: -0.5, color: P.black, hole: P.white });
    ctx.save();
    ctx.translate(ax - 30 * u, ay - 22 * u);
    ctx.rotate(0.32);
    ctx.fillStyle = P.red;
    ctx.fillRect(-250 * u, -24 * u, 500 * u, 48 * u);
    ctx.fillStyle = P.white;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(-180 * u, -6 * u, 360 * u, 8 * u);
    ctx.restore();
    // 锤：握把末端在右上画外，锤头沿弧线从左上落到钢坯上（「/」向），两次
    const L = 1300 * u, hit = Math.PI - 0.42, fc = 0.22 * L, tx = ax - 40 * u, ty = ay - 48 * u;
    const g = [tx - L * Math.cos(hit) - fc * Math.sin(hit), ty - L * Math.sin(hit) + fc * Math.cos(hit)];
    const i1 = s.cueIn('落锤一'), i2 = s.cueIn('落锤二');
    const swing = (tt) => {
      if (tt < i1) return 0.2 * (1 - wk.seg(tt, i1 - 0.22, i1, 'quadIn')) + 0.06 * (1 - wk.seg(tt, 0, i1 - 0.22, 'sineInOut'));
      if (tt < i2) return 0.26 * wk.seg(tt, i1 + 0.15, i2 - 0.5, 'sineInOut') * (1 - wk.seg(tt, i2 - 0.24, i2, 'quadIn'));
      return 0.05 * wk.seg(tt, i2 + 0.5, 3.5, 'sineInOut');
    };
    const ang = (tt) => hit + swing(tt);
    // 第二次落下时的多重曝光：锤在前几帧的位置留下淡影
    if (t > i2 - 0.25 && t < i2 + 0.6) {
      const fade = 1 - wk.seg(t, i2, i2 + 0.6);
      K.expose(ctx, s, (c) => { for (const d of [0.08, 0.16, 0.24]) K.hammer(c, { x: g[0], y: g[1], angle: ang(Math.min(t, i2) - d), len: L, side: -1, color: P.silver }); }, { mode: 'screen', alpha: 0.3 * fade });
    }
    K.hammer(ctx, { x: g[0], y: g[1], angle: ang(t), len: L, side: -1, color: P.black, rim: P.silver });
    // 撞击：一圈局部白光与两束火花
    for (const [ti, seed] of [[i1, 11], [i2, 12]]) {
      const dt = t - ti;
      if (dt >= 0 && dt < 0.35) {
        const gl = ctx.createRadialGradient(ax - 40 * u, ay - 40 * u, 0, ax - 40 * u, ay - 40 * u, 260 * u);
        gl.addColorStop(0, `rgba(236,232,222,${0.9 * (1 - dt / 0.35)})`);
        gl.addColorStop(1, 'rgba(236,232,222,0)');
        ctx.fillStyle = gl;
        ctx.fillRect(ax - 320 * u, ay - 320 * u, 560 * u, 560 * u);
      }
      K.sparks(ctx, { x: ax - 40 * u, y: ay - 46 * u, dt, dir: -1.75, spread: 2.2, n: 70, speed: 1300 * u, g: 2400 * u, life: 0.85, lw: 4 * u, seed });
    }
    ctx.restore();
    K.finish(ctx, s);
  },
});
