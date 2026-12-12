// 全片一本立体书：书板翻开，书页上的纸片（树、小屋、小鹿、太阳、片名横幅）随开合与各自的时间立起来。
(function () {
  const TH = wk.three, PP = wk.pop, P = PP.palette, seg = wk.seg, lerp = wk.lerp;
  const W = 6, D = 8;
  const TREES = [[-4.6, -2.6, 1.9, 0], [-3.1, -1.4, 1.6, 0.15], [-1.6, -2.8, 2.1, 0.3], [-4.0, 0.6, 1.4, 0.45], [1.4, -2.9, 1.8, 0.2], [4.8, -2.2, 2.0, 0.35], [3.4, -3.2, 1.5, 0.5]];
  const build = () => TH.scene('dakaisenlin', (T) => {
    const scene = new T.Scene();
    TH.lights(scene, { hemi: ['#FFF6E8', '#3B4A5A', 1.0], key: { color: '#FFF0D8', intensity: 3.2, pos: [-7, 12, 9], area: 9, radius: 2.5, mapSize: 2048 }, fill: { color: '#BFD7FF', intensity: 0.5, pos: [8, 5, 6] } });
    TH.ground(scene, { shadowOnly: true, opacity: 0.35, y: 0 });
    const book = PP.book(scene, { w: W, d: D, page: PP.pageArt() });
    const lp = PP.pageArt();
    book.left.children[1].material = new T.MeshStandardMaterial({ map: TH.texture(lp), roughness: 0.95 });
    const cards = [];
    TREES.forEach(([x, z, h, d], i) => { const c = PP.card(x < 0 ? book.left : book.right, PP.treeArt(119 + i), h * 0.66, h); c.position.set(x, 0.23, z); cards.push({ c, at: 4.4 + d, dur: 0.8 }); });
    const house = PP.card(book.right, PP.houseArt(), 2.4, 2.0); house.position.set(3.0, 0.23, -0.8); cards.push({ c: house, at: 5.0, dur: 0.9 });
    const deer = PP.card(book.left, PP.deerArt(), 1.6, 1.6); deer.position.set(-2.2, 0.23, 1.6); cards.push({ c: deer, at: 8.2, dur: 0.8 });
    const sun = PP.card(book.left, PP.sunArt(), 1.4, 1.4); sun.position.set(-3.6, 0.23, -3.5);
    const banner = PP.card(scene, PP.bannerArt('打开森林', 'POP-UP BOOK · 纸片立体书'), 7.2, 3.94); banner.position.set(0, 0.25, -4.4);
    return { scene, book, cards, sun, banner, cam: TH.perspective(34) };
  });
  wk.film = {
    draw(ctx, s, view) {
      const t = s.gt, st = build();
      PP.backdrop(ctx, s);
      const open = seg(t, 0.6, 3.8, 'sineInOut');
      st.book.setOpen(open);
      st.cards.forEach(({ c, at, dur }) => PP.raise(c, wk.ease.cubicOut(seg(t, at, at + dur)) * (open > 0.98 ? 1 : 0)));
      // 太阳：拉条把它从书页下面拉上来
      PP.raise(st.sun, 1);
      st.sun.position.y = lerp(-1.4, 1.4, seg(t, 9.2, 10.8, 'sineInOut')) + 0.23;
      st.sun.visible = t > 9.0;
      st.sun.children[0].rotation.z = 0.2 * Math.sin(t * 0.8);
      PP.raise(st.banner, wk.ease.cubicOut(seg(t, 12.2, 13.2)));
      st.banner.visible = t > 12.1;
      TH.look(st.cam, view.pos, view.look);
      st.cam.fov = s.orientation === 'portrait' ? 62 : 34;
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'neutral' });
      return st;
    },
    cam(gt) {
      const mix = (a, b, k) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)) });
      const A = { pos: [2, 13, 16], look: [1, 0, 0] }, B = { pos: [0, 7.5, 11.5], look: [0, 0.8, -1] }, C = { pos: [-0.4, 3.2, 7.2], look: [-0.4, 1.0, -0.8] }, Dv = { pos: [0, 9, 17], look: [0, 1.0, -1.6] };
      return mix(mix(mix(A, B, seg(gt, 3.6, 5.0, 'sineInOut')), C, seg(gt, 7.6, 8.8, 'sineInOut')), Dv, seg(gt, 11.2, 12.8, 'sineInOut'));
    },
  };
})();
