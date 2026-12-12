// 全片一张木桌：五张日程卡（周一到周五）和三张便利贴。相机沿路径低飞，经过的卡片抬起转向镜头。
(function () {
  const TH = wk.three, TT = wk.tt, P = TT.palette, seg = wk.seg, lerp = wk.lerp;
  const CARDS = [
    { title: '周一', sub: '定方向', tag: 'MON', color: P.accent, items: ['确定本周目标', '拆成三件事', '约好评审时间'], pos: [-7, 0, 2], yaw: 8 },
    { title: '周二', sub: '做原型', tag: 'TUE', color: P.blue, items: ['画出流程', '做可点的原型'], progress: 0.4, pos: [-3.2, 0, -1.6], yaw: -6 },
    { title: '周三', sub: '看数据', tag: 'WED', color: P.green, items: ['每天的使用次数'], bars: { values: [3, 5, 4, 8, 6], labels: ['一', '二', '三', '四', '五'], hi: 3 }, pos: [0.6, 0, 1.8], yaw: 5 },
    { title: '周四', sub: '改细节', tag: 'THU', color: P.yellow, items: ['按反馈调整', '补齐文案'], progress: 0.8, pos: [4.4, 0, -1.2], yaw: -9 },
    { title: '周五', sub: '复盘', tag: 'FRI', color: P.accent, items: ['完成了什么', '下周先做什么'], pos: [8.2, 0, 2.2], yaw: 7 },
  ];
  const build = () => TH.scene('yizhoujihua', (T) => {
    const scene = new T.Scene();
    TH.lights(scene, { hemi: ['#FFF4E4', '#5A4232', 1.0], key: { color: '#FFF0DC', intensity: 2.8, pos: [-8, 14, 9], area: 14, radius: 4, mapSize: 2048 }, fill: { color: '#CFE0FF', intensity: 0.5, pos: [10, 6, 6] } });
    TH.mesh(scene, TH.roundedBox(30, 0.6, 16, 0.2, 2), [TH.matte(P.desk2), TH.matte(P.desk2), new T.MeshStandardMaterial({ map: TH.texture(TT.deskArt(), { repeat: [2, 1] }), roughness: 0.6 }), TH.matte(P.desk2), TH.matte(P.desk2), TH.matte(P.desk2)], [0, -0.3, 0]);
    const cards = CARDS.map((c) => TT.card(scene, TT.cardArt(c), { w: 3, h: 4, pos: c.pos, yaw: c.yaw }));
    [['重要！', [-5, 0, -2.8], 14], ['周三\n看数据', [2.6, 0, -2.9], -10], ['放轻松', [6.4, 0, 4.6], 6]].forEach(([tx, p, y]) => TT.note(scene, tx, { pos: p, yaw: y }));
    return { scene, cards, cam: TH.perspective(40, { far: 200 }) };
  });
  const RAISE = [[3.9, 5.3], [6.3, 7.6], [8.8, 10.0], [10.6, 11.2], [11.0, 11.6]];
  wk.film = {
    draw(ctx, s, view) {
      const t = s.gt, st = build();
      TT.backdrop(ctx, s);
      st.cards.forEach((c, i) => {
        const up = wk.ease.cubicOut(seg(t, RAISE[i][0], RAISE[i][1])), all = wk.ease.cubicOut(seg(t, 11.8 + i * 0.12, 12.6 + i * 0.12));
        const down = i === 1 || i === 2 ? 1 - seg(t, [0, 7.8, 10.3][i], [0, 9.0, 11.4][i], 'sineInOut') : 1;
        TT.raise(c, Math.max(up * down, all * 0.7));
      });
      TH.look(st.cam, view.pos, view.look);
      st.cam.fov = s.orientation === 'portrait' ? 62 : 40;
      TH.draw(ctx, s, st.scene, st.cam, { tone: 'neutral' });
      return st;
    },
    cam(gt) {
      const mix = (a, b, k) => ({ pos: a.pos.map((v, i) => lerp(v, b.pos[i], k)), look: a.look.map((v, i) => lerp(v, b.look[i], k)) });
      const A = { pos: [lerp(-2, 0, seg(gt, 0, 3.5)), 14, 16], look: [0.6, 0, 0.4] };
      const B = { pos: [-7.2, 2.4, 9.4], look: [-7, 1.4, 1.6] }, B2 = { pos: [-3.4, 2.3, 5.8], look: [-3.2, 1.2, -1.6] };
      const C = { pos: [0.8, 2.2, 8.2], look: [0.6, 1.3, 1.8] }, D = { pos: [1, 13, 15], look: [0.6, 0.8, 0.2] };
      return mix(mix(mix(mix(A, B, seg(gt, 2.2, 4.2, 'sineInOut')), B2, seg(gt, 4.6, 7.2, 'sineInOut')), C, seg(gt, 7.4, 9.0, 'sineInOut')), D, seg(gt, 10.8, 13.2, 'sineInOut'));
    },
  };
})();
