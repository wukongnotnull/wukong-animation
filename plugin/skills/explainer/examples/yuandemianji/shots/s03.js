// s03 —— 标注：这一排几乎是长方形，宽是半圈周长 πr，高是 r
wk.shot({ render(ctx, t, s) {
  const { box } = wk.film.draw(ctx, s), E = wk.ex, seg = wk.seg;
  E.measure(ctx, s, [box.left, box.bottom], [box.right, box.bottom], 'πr', { k: seg(t, 0.3, 1.2), offset: 50 });
  E.measure(ctx, s, [box.left, box.bottom], [box.left, box.top], 'r', { k: seg(t, 1.0, 1.8), offset: -50, color: E.palette.red });
  E.caption(ctx, s, '宽是半圈周长 πr，高是 r', { k: seg(t, 1.6, 2.1) });
} });
