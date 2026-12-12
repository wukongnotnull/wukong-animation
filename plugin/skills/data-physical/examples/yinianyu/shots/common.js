// 全片一块数据木板：十二根亚克力水柱表示每月降水（示意数据，毫米）。柱子依次升起，峰值变色。
(function () {
  const TH = wk.three, D = wk.dp, P = D.palette, seg = wk.seg, lerp = wk.lerp;
  const MONTHS = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
  const RAIN = [38, 46, 72, 96, 148, 226, 312, 268, 154, 82, 54, 36];
  const BW = 16, BD = 6, SCALE = 7.5 / 312, PEAK = 6;
  const build = () => TH.scene('yinianyu', (T) => {
    const scene = new T.Scene();
    TH.lights(scene, { hemi: ['#FFF8EE', '#9C8A72', 1.1], key: { color: '#FFF1DE', intensity: 2.8, pos: [-10, 16, 12], area: 12, radius: 4, mapSize: 2048 }, fill: { color: '#D8E6FF', intensity: 0.5, pos: [12, 6, 4] } });
    TH.mesh(scene, new T.PlaneGeometry(120, 120), TH.matte(P.desk, { roughness: 0.9 }), [0, 0, 0], [-90, 0, 0]);
    D.board(scene, BW, BD, MONTHS, { title: '月降水量 · mm（示意）' });
    const xs = D.slots(12, BW);
    const cols = xs.map((x, i) => { const c = D.column(scene, 0.9, 0.9, { color: i === PEAK ? P.acrylic : P.acrylic }); c.position.set(x, 0.4, -0.6); return c; });
    return { scene, cols, xs, cam: TH.perspective(30, { far: 300 }) };
  });
  wk.film = {
    RAIN, SCALE, PEAK,
    draw(ctx, s, view) {
      const t = s.gt, st = build(), T = TH.lib();
      D.backdrop(ctx, s);
      st.cols.forEach((c, i) => {
        const k = wk.ease.cubicOut(seg(t, 3.7 + i * 0.3, 4.9 + i * 0.3));
        c.visible = k > 0.002; c.scale.y = Math.max(1e-3, RAIN[i] * SCALE * k);
        const hot = i === PEAK ? seg(t, 8.4, 9.0) : 0;
        c.material.color.set(P.acrylic).lerp(new T.Color(P.peak), hot);
      });
      TH.look(st.cam, view.pos, view.look);
      st.cam.fov = s.orientation === 'portrait' ? 56 : 30;
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'neutral' });
      D.sample(ctx, s, { alpha: seg(t, 0.3, 0.8) });
      return st;
    },
    top(i) { return [this.xs(i), 0.4 + RAIN[i] * SCALE, -0.6]; },
    xs(i) { return D.slots(12, BW)[i]; },
    cam(gt) {
      const mix = (a, b, k) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)) });
      const A = { pos: [lerp(-3, -2, seg(gt, 0, 3.5)), 18, 21], look: [0, 0, 0] }, B = { pos: [-4, 9, 21], look: [0, 3.2, 0] };
      const px = D.slots(12, BW)[PEAK], C = { pos: [px + 4.5, 7.6, 8.6], look: [px, 5.2, -0.6] }, E = { pos: [lerp(17, 19, seg(gt, 11.5, 15)), 6.5, 13], look: [0.5, 2.6, -0.6] };
      return mix(mix(mix(A, B, seg(gt, 3.0, 4.6, 'sineInOut')), C, seg(gt, 7.4, 8.6, 'sineInOut')), E, seg(gt, 11.0, 12.6, 'sineInOut'));
    },
  };
})();
