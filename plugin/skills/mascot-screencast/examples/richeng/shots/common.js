// 全片同一屏：日历软件窗口；小机器人在窗口上走动。
(function () {
  const M = wk.mascot;
  function layout(s) {
    const u = s.u, win = { x: 0.08 * s.W, y: 0.08 * s.H, w: 0.84 * s.W, h: 0.84 * s.H };
    return {
      win,
      cal: { x: win.x + 40 * u, y: win.y + 150 * u, w: win.w - 80 * u, h: win.h - 190 * u },
      btn: { x: win.x + win.w - 260 * u, y: win.y + 78 * u, w: 220 * u, h: 52 * u },
      dlg: { x: s.W / 2 - 330 * u, y: s.H / 2 - 120 * u, w: 660 * u, h: 260 * u },
      floor: win.y + 136 * u,
    };
  }
  wk.film = {
    layout,
    views(s) { const L = layout(s); return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, btn: { cx: L.btn.x + 40 * s.u, cy: L.btn.y + 60 * s.u, zoom: 1.7 }, input: { cx: s.W / 2, cy: s.H / 2 - 10 * s.u, zoom: 1.6 } }; },
    /** st: { bot: {x, pose, flip, jump}, bubble: {text, k, count}, press, hover, dlg: {k, typed, focus, okPress}, event } */
    scene(ctx, s, v, st) {
      const L = layout(s), u = s.u;
      ctx.save();
      M.view(ctx, s, v);
      M.desk(ctx, s);
      M.window(ctx, s, L.win, '日历');
      M.text(ctx, '2026 年 12 月', L.win.x + 40 * u, L.win.y + 104 * u, { size: 34 * u, weight: '700' });
      M.button(ctx, s, L.btn, '＋ 新建日程', { pressed: st.press ?? 0, hover: st.hover ?? 0 });
      M.calendar(ctx, s, L.cal, { today: 9, events: [{ day: 3, text: '组会', color: '#22B07D' }, { day: 16, text: '体检', color: '#FFB020' }, { day: 10, text: '喝咖啡 15:00', color: '#4C6FFF', k: st.event ?? 0 }] });
      const d = st.dlg;
      let boxes = null;
      if (d) boxes = M.dialog(ctx, s, L.dlg, { k: d.k, title: '新建日程', value: '周五下午三点 喝咖啡', placeholder: '输入时间和事情…', typed: d.typed, focus: d.focus, mask: L.win });
      if (boxes && d.k > 0) M.button(ctx, s, boxes.ok, '保存', { pressed: d.okPress ?? 0 });
      const b = st.bot, sc = 6 * u;
      if (b) {
        const by = (b.y ?? L.floor) - (b.jump ?? 0) * 40 * u;
        M.bot(ctx, b.x, by, b.pose, sc, b.flip);
        if (st.bubble) M.bubble(ctx, s, st.bubble.text, b.x, by - 15 * sc, { k: st.bubble.k, count: st.bubble.count, scale: 4 * u });
      }
      ctx.restore();
    },
  };
})();
