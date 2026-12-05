// 全片同一幅画：场景几何与"画到哪一步"。各镜只传进度与取景。
(function () {
  const G = wk.gongbi;
  /** 画内坐标（1080p 设计，乘 u） */
  function layout(s) {
    const W = s.W, H = s.H, u = s.u;
    return {
      branch: [[0.04 * W, 0.98 * H], [0.16 * W, 0.8 * H], [0.3 * W, 0.66 * H], [0.47 * W, 0.5 * H], [0.6 * W, 0.42 * H], [0.74 * W, 0.4 * H]],
      twig: [[0.3 * W, 0.66 * H], [0.24 * W, 0.52 * H], [0.22 * W, 0.42 * H]],
      peony: { x: 0.43 * W, y: 0.44 * H, r: 185 * u, seed: 11 },
      bud: { x: 0.215 * W, y: 0.4 * H, r: 92 * u, seed: 5, kind: 'white' },
      leaves: [
        { x: 0.36 * W, y: 0.6 * H, len: 170 * u, angle: 2.5 },
        { x: 0.4 * W, y: 0.56 * H, len: 150 * u, angle: 1.9, bend: -0.12 },
        { x: 0.5 * W, y: 0.5 * H, len: 160 * u, angle: 0.5 },
        { x: 0.47 * W, y: 0.54 * H, len: 140 * u, angle: 1.2, bend: -0.1 },
        { x: 0.24 * W, y: 0.5 * H, len: 120 * u, angle: 3.4, bend: 0.18 },
        { x: 0.25 * W, y: 0.55 * H, len: 110 * u, angle: 0.2 },
        { x: 0.18 * W, y: 0.78 * H, len: 130 * u, angle: 3.6 },
      ],
      bird: { x: 0.66 * W, y: 0.41 * H, size: 1.3 },
      inscription: { x: 0.88 * W, y: 0.14 * H, size: 54 * u },
      sign: { x: 0.83 * W, y: 0.16 * H, size: 30 * u },
      seal: { x: 0.83 * W, y: 0.44 * H, size: 58 * u },
    };
  }
  /** 取景：整幅 / 花头特写 / 枝头中景（画内中心与倍数） */
  wk.film = {
    layout,
    views(s) {
      const L = layout(s);
      return {
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
        flower: { cx: L.peony.x, cy: L.peony.y, zoom: 2.3 },
        bird: { cx: L.bird.x - 30 * s.u, cy: L.bird.y - 90 * s.u, zoom: 1.7 },
      };
    },
    /** 在两个取景之间缓动（sineInOut） */
    blend(a, b, k) {
      return { cx: wk.lerp(a.cx, b.cx, k), cy: wk.lerp(a.cy, b.cy, k), zoom: Math.exp(wk.lerp(Math.log(a.zoom), Math.log(b.zoom), k)) };
    },
    /**
     * 画整幅：st = { branch, leafLine, leafColor, flowerLine, flowerColor, birdLine, birdColor, head, text, seal }
     */
    scene(ctx, s, view, st) {
      const L = layout(s), u = s.u;
      G.silk(ctx, s);
      ctx.save();
      G.view(ctx, s, view);
      G.branch(ctx, L.branch, { width: 26 * u, line: st.branch, color: st.leafColor, u });
      G.branch(ctx, L.twig, { width: 12 * u, line: st.branch, color: st.leafColor, u });
      L.leaves.forEach((lf, i) => G.leaf(ctx, { ...lf, line: wk.stagger(st.leafLine, i, L.leaves.length, 0, 1, 0.6), color: wk.stagger(st.leafColor, i, L.leaves.length, 0, 1, 0.5), u }));
      G.peony(ctx, { ...L.bud, line: st.flowerLine, color: st.flowerColor, u });
      G.peony(ctx, { ...L.peony, line: st.flowerLine, color: st.flowerColor, u });
      if (st.birdLine > 0) G.bird(ctx, { ...L.bird, line: st.birdLine, color: st.birdColor, head: st.head || 0, u });
      ctx.restore();
      if (st.text > 0) {
        G.inscribe(ctx, '國色朝酣酒', { ...L.inscription, progress: st.text });
        G.inscribe(ctx, '丙午冬日寫', { ...L.sign, progress: wk.seg(st.text, 0.6, 1), alpha: 0.75 });
      }
      if (st.seal > 0) G.seal(ctx, { ...L.seal, text: '悟空', progress: st.seal, seed: 3 });
    },
  };
})();
