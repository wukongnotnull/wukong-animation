// 全片同一个跨页：左页满版图，右页文字。
(function () {
  const M = wk.magazine, V = wk.vg, P = wk.magazine.palette;
  const BODY = '清晨七点，面包房的灯先亮起来。骑车的人不按铃，过路的人不赶路。河对岸的钟楼每到整点敲一次，没有人抬头看表。午后店铺都关着门，老板在后院睡觉。等太阳落到屋顶后面，整座城才慢慢醒过来，把桌椅搬到街上。';
  function layout(s) {
    const u = s.u;
    return { photo: { x: 70 * u, y: 70 * u, w: s.W / 2 - 110 * u, h: s.H - 190 * u }, tx: s.W / 2 + 70 * u, tw: s.W / 2 - 160 * u };
  }
  wk.film = {
    views(s) { const L = layout(s); return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, photo: { cx: L.photo.x + L.photo.w / 2, cy: L.photo.y + L.photo.h * 0.5, zoom: 1.4 }, text: { cx: L.tx + L.tw / 2, cy: 0.6 * s.H, zoom: 1.35 } }; },
    /** st: { photo, sun, lit, label, head, cap, deck, drop, body, quote, folio } */
    scene(ctx, s, v, st) {
      const u = s.u, L = layout(s), x = L.tx;
      ctx.save();
      V.view(ctx, s, v);
      M.paper(ctx, s);
      M.photo(ctx, L.photo, st.photo ?? 0, (c) => M.cityscape(c, L.photo, { sun: st.sun ?? 0, lit: st.lit ?? 0.15, t: s.gt, u }));
      M.small(ctx, '傍晚六点，河边。', { x: L.photo.x, y: L.photo.y + L.photo.h + 40 * u, size: 20 * u, rise: st.cap ?? 0 });
      M.label(ctx, 'TRAVEL  ·  旅行', { x, y: 130 * u, size: 20 * u, k: st.label ?? 0, u });
      M.headline(ctx, ['一座', '慢下来的城'], { x: x - 6 * u, y: 290 * u, size: 132 * u, k: st.head ?? 0 });
      V.paragraph(ctx, '在这里，午饭要吃两个小时，傍晚的河边坐满了人。', { x, y: 520 * u, w: L.tw, size: 30 * u, family: 'Noto Sans SC', weight: '500', color: P.teal, progress: st.deck ?? 0 });
      M.small(ctx, '文 / 悟空    图 / 代码绘制', { x, y: 580 * u, size: 18 * u, rise: wk.seg(st.deck ?? 0, 0.5, 1) });
      const cw = (L.tw - 50 * u) / 2;
      M.dropcap(ctx, BODY[0], { x: x - 4 * u, y: 632 * u, size: 118 * u, k: st.drop ?? 0 });
      M.flow(ctx, BODY.slice(1), { x, y: 672 * u, w: cw, gap: 50 * u, cols: 2, rows: 6, size: 24 * u, lead: 1.72, indent: { lines: 3, w: 132 * u }, k: st.body ?? 0 });
      M.pullquote(ctx, '「没有人抬头看表。」', { x: x + cw + 50 * u, y: 900 * u, size: 33 * u, k: st.quote ?? 0, u });
      ctx.restore();
      M.folio(ctx, s, '042', '043', 'SLOW · 第 7 期', st.folio ?? 0);
    },
  };
})();
