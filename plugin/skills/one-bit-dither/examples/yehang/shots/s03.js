// s03 —— 小船、灯笼、光束扫到船上（静止取景）
wk.shot({
  render(ctx, t, s) {
    const beam = Math.PI * 0.95 + (s.gt - 4.4) * 0.5;
    wk.onebit.present(ctx, s, wk.film.draw(s, { beam, beamOn: 1, boatX: 86.4 + t * 4.8, view: { cx: 104, cy: 122, zoom: 1.8 } }));
  },
});
