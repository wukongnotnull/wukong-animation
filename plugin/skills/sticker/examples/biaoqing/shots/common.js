// 全片一桌贴纸：六张表情两排排开，各自两帧来回跳；镜头推近、平移、拉回。
(function () {
  const K = wk.sticker, P = wk.sticker.palette, seg = wk.seg, lerp = wk.lerp;
  const DEFS = [
    { id: 'shoudao', face: 'wink', arm: 'salute', word: '收到！', color: P.blue, move: 'bob', at: [0.22, 0.45], props: [['check', -0.33, -0.26, 0.055]] },
    { id: 'haha', face: 'laugh', arm: 'up', word: '哈哈哈', color: P.red, move: 'shake', at: [0.5, 0.45], props: [['drop', -0.34, -0.3, 0.035], ['drop', 0.34, -0.3, 0.035]] },
    { id: 'zaoan', face: 'happy', arm: 'wave', word: '早安', color: P.yellow, move: 'tilt', at: [0.78, 0.45] },
    { id: 'wuwu', face: 'cry', arm: 'down', word: '呜呜', color: P.blue, move: 'tremble', at: [0.22, 0.79] },
    { id: 'aile', face: 'love', arm: 'cheek', word: '爱了', color: P.pink, move: 'pulse', at: [0.5, 0.79], props: [['heart', -0.33, -0.3, 0.05], ['heart', 0.34, -0.34, 0.04], ['heart', 0.3, -0.12, 0.03]] },
    { id: 'wanan', face: 'sleep', arm: 'down', word: '晚安', color: P.purple, move: 'breathe', at: [0.78, 0.79], props: [['zzz', 0.27, -0.3, 0.05], ['zzz', 0.36, -0.4, 0.035]] },
  ];
  wk.film = {
    views(s) { return { full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 }, one: { cx: 0.22 * s.W, cy: 0.45 * s.H, zoom: 2.3 }, pair: { cx: 0.5 * s.W, cy: 0.62 * s.H, zoom: 1.5 } }; },
    blend(a, b, k) { return { cx: lerp(a.cx, b.cx, k), cy: lerp(a.cy, b.cy, k), zoom: Math.exp(lerp(Math.log(a.zoom), Math.log(b.zoom), k)) }; },
    scene(ctx, s, v) {
      const t = s.gt, u = s.u, size = 370 * u;
      ctx.save();
      ctx.translate(s.W / 2, s.H / 2); ctx.scale(v.zoom, v.zoom); ctx.translate(-v.cx, -v.cy);
      K.bg(ctx, s);
      K.place(ctx, K.label('title', '今日份表情', 620 * u, P.yellow), { x: 0.5 * s.W, y: 0.13 * s.H, scale: K.pop(seg(t, 0.15, 0.6)), rot: -0.03 + Math.sin(t * 1.5) * 0.015, u });
      DEFS.forEach((d, i) => {
        const k = seg(t, 0.5 + i * 0.36, 0.95 + i * 0.36), f = Math.floor(t * 4 + i * 0.5) % 2, img = K.emote({ ...d, size }, f);
        let x = d.at[0] * s.W, y = d.at[1] * s.H, rot = (i % 2 ? 0.05 : -0.05) + (1 - k) * -0.5, sx = 1, sy = 1;
        if (d.move === 'tilt') rot += Math.sin(t * 3) * 0.06;
        if (d.move === 'bob') y += Math.sin(t * 4) * 6 * u;
        if (d.move === 'shake') { rot += (f ? 0.07 : -0.07); y += f ? -6 * u : 0; }
        if (d.move === 'tremble') x += (f ? 3 : -3) * u;
        if (d.move === 'breathe') { sy = 1 + Math.sin(t * 1.6) * 0.03; sx = 1 - Math.sin(t * 1.6) * 0.015; }
        if (d.move === 'pulse') { sx = sy = 1 + Math.sin(t * 5) * 0.035; }
        // 最后一镜：从左到右挨个蹦一下
        const hop = Math.sin(seg(t, 11.5 + i * 0.16, 12.0 + i * 0.16) * Math.PI);
        y -= hop * 46 * u; sy *= 1 + hop * 0.06;
        K.place(ctx, img, { x, y, scale: K.pop(k), rot, sx, sy, u });
      });
      const kb = seg(t, 13.0, 13.5);
      if (kb > 0) {
        const f = Math.floor(t * 4) % 2, big = K.emote({ id: 'bye', face: 'happy', arm: 'wave', word: '明天见！', color: P.red, size: 640 * u, props: [['star', -0.36, -0.28, 0.045], ['star', 0.38, -0.2, 0.035]] }, f);
        K.place(ctx, big, { x: 0.5 * s.W, y: 0.55 * s.H, scale: K.pop(kb), rot: -0.06 + (1 - kb) * 0.6 + Math.sin(t * 3) * 0.03, u });
      }
      ctx.restore();
    },
  };
})();
