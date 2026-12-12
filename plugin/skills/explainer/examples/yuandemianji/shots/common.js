// 全片一块黑板：一个圆 → 切成十二块扇形 → 排成近似长方形 → 写出面积公式。布局按全片时间推进。
(function () {
  const E = wk.ex, P = E.palette, seg = wk.seg, lerp = wk.lerp;
  wk.film = {
    layout(s) {
      const p = s.orientation === 'portrait', u = s.u, r = (p ? 230 : 250) * u;
      return { r, circle: [s.W / 2, (p ? 0.4 : 0.47) * s.H], row: [s.W / 2, (p ? 0.4 : 0.5) * s.H] };
    },
    draw(ctx, s) {
      const t = s.gt, u = s.u, L = this.layout(s);
      E.board(ctx, s);
      // 圆：画出来；切开后由扇形接替
      const cut = seg(t, 3.6, 4.2);
      if (cut < 1) {
        ctx.save(); ctx.translate(...L.circle); ctx.globalAlpha = 1 - cut;
        const c = new Path2D(); c.arc(0, 0, L.r, -Math.PI / 2, Math.PI * 1.5);
        E.drawIn(ctx, c, Math.PI * 2 * L.r, seg(t, 0.2, 1.6), { stroke: P.chalk, fill: P.blue, width: 4 * u, fillAlpha: 0.45 });
        ctx.restore();
        // 半径
        const kr = seg(t, 1.6, 2.4);
        if (kr > 0) {
          ctx.save(); ctx.globalAlpha = 1 - cut; ctx.strokeStyle = P.yellow; ctx.lineWidth = 4 * u; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(...L.circle); ctx.lineTo(L.circle[0] + L.r * kr, L.circle[1]); ctx.stroke();
          ctx.fillStyle = P.yellow; ctx.beginPath(); ctx.arc(...L.circle, 6 * u, 0, Math.PI * 2); ctx.fill();
          ctx.font = `italic ${wk.font('Inter', 48 * u, '700')}`; ctx.textAlign = 'center'; ctx.globalAlpha = (1 - cut) * seg(t, 2.2, 2.6); ctx.fillText('r', L.circle[0] + L.r / 2, L.circle[1] - 22 * u);
          ctx.restore();
        }
      }
      let box = null;
      if (cut > 0) {
        // 切成扇形：先在原位出现，再排成一行
        ctx.save(); ctx.globalAlpha = cut;
        box = E.wedges(ctx, s, { cx: L.circle[0], cy: L.circle[1], r: L.r, n: 12, k: seg(t, 4.4, 7.6), row: L.row, width: 3 * u });
        ctx.restore();
      }
      return { L, box };
    },
  };
})();
