// 全片一池水：靛蓝、朱红、金黄先后滴入、晕开、相混，最后淡下去，墨聚成「融」字。
(function () {
  const F = wk.fluid, P = wk.fluid.palette, seg = wk.seg, lerp = wk.lerp;
  wk.film = {
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, near: { cx: 0.42 * s.W, cy: 0.48 * s.H, zoom: 2.0 }, mid: { cx: 0.5 * s.W, cy: 0.47 * s.H, zoom: 1.3 } }; },
    blend(a, b, k) { return { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    scene(ctx, s, v) {
      const t = s.gt, H = s.H, W = s.W, fade = 1 - 0.72 * seg(t, 11.2, 13.2, 'sineInOut');
      const grow = (a, b, r) => wk.ease.cubicOut(seg(t, a, b)) * r * H;
      const drops = [
        { x: 0.38 * W, y: 0.46 * H, r: grow(0.6, 6.5, 0.42), color: P.indigo, strength: 0.92 * fade },
        { x: 0.62 * W, y: 0.56 * H, r: grow(5.0, 10.5, 0.4), color: P.vermilion, strength: 0.9 * fade },
        { x: 0.52 * W, y: 0.28 * H, r: grow(8.2, 12.5, 0.3), color: P.gold, strength: 0.85 * fade },
      ];
      const mask = F.textMask(s, '融', { x: W / 2, y: 0.47 * H, size: 600 * s.u });
      F.render(ctx, s, { t, view: v, drops, mask, maskAmount: seg(t, 11.4, 13.4, 'sineInOut') });
      F.caption(ctx, 'FLUID  ·  流体', { x: W / 2, y: 0.88 * H, size: 32 * s.u, alpha: seg(t, 13.2, 14.0) });
    },
  };
})();
