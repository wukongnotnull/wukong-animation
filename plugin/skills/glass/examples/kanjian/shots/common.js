// 全片一幅底图（渐变、细网格、大字）加几块玻璃：透镜、三张磨砂卡片、一条横条。位置都是全片时间的函数。
(function () {
  const G = wk.glass, V = wk.vg || null, seg = wk.seg, lerp = wk.lerp;
  const CARDS = [['折射', '边缘把光掰弯'], ['磨砂', '背后化成柔光'], ['高光', '亮边勾出厚度']];
  function lensAt(s, t) {
    const x = lerp(-0.14, 0.36, seg(t, 0.4, 2.8, 'sineInOut')) + lerp(0, 0.27, seg(t, 3.5, 7.4, 'sineInOut')) + lerp(0, 0.24, seg(t, 7.5, 9.0, 'sineInOut'));
    const y = 0.5 + 0.03 * Math.sin(t * 1.3) - lerp(0, 0.3, seg(t, 7.5, 9.0, 'sineInOut'));
    return { x: x * s.W, y: y * s.H, r: lerp(190, 96, seg(t, 7.5, 9.0, 'sineInOut')) * s.u };
  }
  wk.film = {
    lensAt,
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, mid: { cx: s.W / 2, cy: 0.56 * s.H, zoom: 1.22 } }; },
    blend(a, b, k) { return { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    scene(ctx, s, v) {
      const t = s.gt, u = s.u, W = s.W, H = s.H, L = G.layer(s), g = L.ctx;
      g.save();
      G.backdrop(g, s, t);
      g.translate(W / 2, H / 2); g.scale(v.zoom, v.zoom); g.translate(-v.cx, -v.cy);
      G.grid(g, s, 80 * u, 0.09);
      G.text(g, '看见', { x: 0.5 * W, y: 0.47 * H, size: 400 * u, weight: '700', alpha: seg(t, 0.1, 0.8) * lerp(1, 0.55, seg(t, 7.6, 8.8)) });
      G.text(g, 'SEE THROUGH', { x: 0.5 * W, y: 0.8 * H, size: 44 * u, family: 'Inter', weight: '800', tracking: 0.5, alpha: 0.75 * seg(t, 0.5, 1.2) });
      g.restore();
      // 玻璃
      const shapes = [], ln = lensAt(s, t);
      CARDS.forEach((c, i) => { const k = wk.ease.cubicOut(seg(t, 7.7 + i * 0.3, 8.7 + i * 0.3)); if (k > 0) shapes.push(G.panel((0.25 + i * 0.25) * W, lerp(1.45, 0.57, k) * H, 400 * u, 500 * u, { r: 44 * u, frost: 16 * u, bevel: 20 * u, power: 30 * u, tint: G.palette.bg, tintAmount: 0.26 })); });
      const kb = wk.ease.cubicOut(seg(t, 11.3, 12.2));
      if (kb > 0) shapes.push(G.panel(0.5 * W, lerp(-0.12, 0.13, kb) * H, 760 * u, 110 * u, { r: 55 * u, bevel: 40 * u, power: 44 * u, tintAmount: 0.05 }));
      shapes.push(G.lens(ln.x, ln.y, ln.r, { mag: 1.45 }));
      const k2 = seg(t, 4.6, 5.2);
      if (k2 > 0 && t < 9) shapes.push(G.lens((0.3 + 0.02 * Math.sin(t)) * W, (0.3 + 0.02 * Math.cos(t * 1.2)) * H, 84 * u * (1 + 0.2 * Math.sin(k2 * Math.PI)) * Math.min(1, k2 * 2) * (1 - seg(t, 7.6, 8.4)), { mag: 1.5 }));
      G.render(ctx, s, L.canvas, shapes.map((sh) => G.project(sh, v, s)));
      // 浮在玻璃表面的字
      ctx.save();
      ctx.translate(W / 2, H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
      CARDS.forEach((c, i) => {
        const k = wk.ease.cubicOut(seg(t, 7.7 + i * 0.3, 8.7 + i * 0.3)), a = seg(t, 8.5 + i * 0.3, 9.1 + i * 0.3), x = (0.25 + i * 0.25) * W, y = lerp(1.45, 0.57, k) * H;
        if (a <= 0) return;
        ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 5 * u; ctx.beginPath(); ctx.arc(x, y - 110 * u, 46 * u, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(x - 14 * u, y - 124 * u, 12 * u, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        G.text(ctx, c[0], { x, y: y + 20 * u, size: 68 * u, alpha: a });
        G.text(ctx, c[1], { x, y: y + 106 * u, size: 30 * u, weight: '500', alpha: a * 0.85 });
      });
      G.text(ctx, '玻璃折射  ·  GLASS', { x: 0.5 * W, y: lerp(-0.12, 0.13, kb) * H, size: 40 * u, weight: '700', tracking: 0.12, alpha: seg(t, 12.0, 12.6) });
      ctx.restore();
    },
  };
  void V;
})();
