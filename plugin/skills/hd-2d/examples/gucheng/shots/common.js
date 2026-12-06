// 全片同一座古城：远景（天空、古城）、中景（街道、路灯、旅人）、近景（枝叶栅栏）三层。
(function () {
  const H = wk.hd2d, X = wk.px;
  wk.film = {
    /** o: { cam（镜头横移，像素格）, zoom, cy, heroX, walking, lit, lamp, dusk（0 黄昏 → 1 入夜）, title } */
    scene(ctx, s, o) {
      const cam = o.cam ?? 0, z = o.zoom ?? 1, cy = o.cy ?? 90, dusk = o.dusk ?? 0;
      const far = H.layer('far'), mid = H.layer('mid'), near = H.layer('near');
      const fi = Math.floor(cam * 0.25), mi = Math.floor(cam), ni = Math.floor(cam * 1.8);
      H.sky(far.ctx, 70 + dusk * 40);
      H.castle(far.ctx, -fi);
      H.street(mid.ctx, -mi, o.lit ?? 0.2);
      const lx = 190 - mi;
      H.lamp(mid.ctx, lx, o.lamp ?? 0);
      H.hero(mid.ctx, (o.heroX ?? 120) - mi, 141, s.gt, o.walking);
      H.foreground(near.ctx, -ni);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, s.W, s.H);
      H.compose(ctx, s, far, { offset: cam * 0.25 - fi, blur: 6 * s.u * z, zoom: z, cy });
      H.compose(ctx, s, mid, { offset: cam - mi, zoom: z, cy });
      if (dusk > 0) { ctx.fillStyle = `rgba(20,24,60,${0.45 * dusk})`; ctx.fillRect(0, 0, s.W, s.H); }
      // 灯光（中景坐标 → 成片坐标）
      const k = Math.max(s.W / H.W, s.H / H.H) * z, toX = (x) => s.W / 2 + (x - H.W / 2 - (cam - mi)) * k, toY = (y) => s.H / 2 + (y - cy) * k;
      H.glow(ctx, toX(lx + 1), toY(102), 90 * s.u * z, o.lamp ?? 0);
      H.rays(ctx, s, 1 - dusk, s.gt);
      H.dust(ctx, s, s.gt, 36, 1 - 0.4 * dusk);
      H.compose(ctx, s, near, { offset: cam * 1.8 - ni, blur: 10 * s.u * z, zoom: z, cy, alpha: 0.95 });
      if ((o.title ?? 0) > 0) {
        ctx.save();
        ctx.globalAlpha = wk.ease.sineInOut(o.title);
        ctx.font = wk.font('Noto Sans SC', Math.round(96 * s.u), '700');
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(255,200,120,0.8)';
        ctx.shadowBlur = 30 * s.u;
        ctx.fillStyle = '#FFF2D8';
        ctx.fillText('古城黄昏', s.W / 2, s.H * 0.3);
        ctx.restore();
      }
      H.finish(ctx, s);
    },
  };
})();
