// 《一天》四个场景：清晨的街、正午的四格机器、钟面与烟囱的叠印、傍晚的桥。
// 节拍 120 BPM，首拍 0.5s（一拍 15 帧）；画面内的重复运动都踩在拍上。场景按全片时间 gt 画，跨镜连续。
(function () {
  const C = wk.citysym, TAU = Math.PI * 2;
  const BPM = 120, OFF = 0.5;
  const beats = (gt) => ((gt - OFF) * BPM) / 60;
  // 清晨的卷帘：两侧对称，36 个位置按固定顺序分 6 拍升起，每拍 6 扇
  const rank = (() => { const r = wk.rng(61), a = Array.from({ length: 36 }, (_, i) => i); for (let i = 35; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; })();

  function dawn(c, s, gt) {
    const b = beats(gt);
    C.street(c, s, {
      light: 0.3 + 0.7 * wk.seg(gt, 0, 4, 'sineInOut'),
      lamps: 1 - wk.seg(gt, 0.4, 2.2),
      zoom: 1 + 0.12 * wk.seg(gt, 0, 4.2, 'sineInOut'),
      open: (i) => wk.ease.cubicInOut(wk.clamp((b - Math.floor(rank[i % 36] / 6)) / 0.45)),
    });
    C.title(c, s, '一　天', { x: s.W / 2, y: 0.42 * s.H, size: 140 * s.u, progress: wk.seg(gt, 0.6, 1.4) * (1 - wk.seg(gt, 2.4, 3.2)) });
  }

  function machines(c, s, gt, gutter) {
    const u = s.u;
    const st = C.step(gt, { bpm: BPM, offset: OFF, dur: 0.4 });
    C.grid(c, s, { cols: 2, rows: 2, gutter }, (cell, i) => {
      const { x, y, w, h } = cell;
      if (i === 0) {
        const bg = c.createLinearGradient(0, y, 0, y + h);
        bg.addColorStop(0, '#3E3E3B'); bg.addColorStop(1, '#262624');
        c.fillStyle = bg; c.fillRect(x, y, w, h);
        c.fillStyle = 'rgba(255,255,255,0.12)';
        for (let k = 0; k < 14; k++) for (const yy of [y + h * 0.06, y + h * 0.94]) { c.beginPath(); c.arc(x + (k + 0.5) * (w / 14), yy, 4 * u, 0, TAU); c.fill(); }
        // 三个咬合的齿轮：拍点上转一齿、停住
        const n1 = 18, n2 = 11, n3 = 9, r1 = h * 0.3, r2 = (r1 * n2) / n1, r3 = (r1 * n3) / n1;
        const a1 = (st * TAU) / n1, c1 = [x + w * 0.36, y + h * 0.6], c2 = [c1[0] + r1 + r2, c1[1]], ang3 = -Math.PI * 0.3, c3 = [c1[0] + Math.cos(ang3) * (r1 + r3), c1[1] + Math.sin(ang3) * (r1 + r3)];
        C.gear(c, { x: c1[0], y: c1[1], r: r1, teeth: n1, angle: a1, tone: 150 });
        C.gear(c, { x: c2[0], y: c2[1], r: r2, teeth: n2, angle: Math.PI + Math.PI / n2 - (a1 * n1) / n2, tone: 110, holes: 4 });
        C.gear(c, { x: c3[0], y: c3[1], r: r3, teeth: n3, angle: ang3 + Math.PI + Math.PI / n3 - ((a1 - ang3) * n1) / n3, tone: 185, holes: 3 });
      } else if (i === 1) {
        const bg = c.createLinearGradient(0, y, 0, y + h);
        bg.addColorStop(0, '#8A8A84'); bg.addColorStop(1, '#5A5A56');
        c.fillStyle = bg; c.fillRect(x, y, w, h);
        const r = h * 0.22, ang = gt * 3.2;
        C.wheel(c, { x: x + w * 0.6, y: y + h * 0.55, r, angle: ang, travel: ang * r, w });
      } else if (i === 2) {
        C.feet(c, { x, y, w, h, t: gt, n: 6, seed: 4 });
      } else {
        const b2 = beats(gt) / 2, fb = b2 - Math.floor(b2);
        const press = b2 < 0 ? 0 : fb > 0.5 && fb < 0.85 ? Math.sin((Math.PI * (fb - 0.5)) / 0.35) : 0;
        C.belt(c, { x, y, w, h, step: C.step(gt, { bpm: BPM, offset: OFF, every: 2, dur: 0.3 }), press });
      }
    });
  }

  function stone(c, s) {
    const img = wk.c2d.cached(`city-stone:${s.W}x${s.H}`, s.W, s.H, (g) => {
      const r = wk.rng(71);
      g.fillStyle = '#7C7C76'; g.fillRect(0, 0, s.W, s.H);
      const bh = 0.07 * s.H;
      for (let row = 0; row * bh < s.H; row++) for (let x = -(row % 2) * 0.06 * s.W; x < s.W; x += 0.12 * s.W) {
        g.fillStyle = `rgba(${r.int(90, 140)},${r.int(90, 140)},${r.int(86, 132)},1)`;
        g.fillRect(x + 3, row * bh + 3, 0.12 * s.W - 6, bh - 6);
      }
    });
    c.drawImage(img, 0, 0);
  }

  function clock(c, s, gt) {
    const t = gt - 8, z = 1 + 0.14 * wk.seg(gt, 7, 11.5, 'sineInOut'), light = 0.85 - 0.45 * wk.seg(gt, 8, 11.5);
    c.save();
    c.translate(s.W / 2, s.H / 2); c.scale(z, z); c.translate(-s.W / 2, -s.H / 2);
    stone(c, s);
    C.clock(c, { x: s.W / 2, y: s.H / 2, r: 0.4 * s.H, hours: 14 + 4 * wk.seg(gt, 7.6, 11.6) });
    c.restore();
    // 叠印：烟囱与烟以暗部叠在钟面上
    C.superimpose(c, s, 0.62, (l) => C.chimneys(l, s, { t: gt, light }), 'multiply');
    // 天色随时间变暗
    c.fillStyle = `rgba(0,0,0,${0.3 * wk.seg(t, 0, 3.5)})`; c.fillRect(0, 0, s.W, s.H);
  }

  function dusk(c, s, gt) {
    const ramp = Math.max(0, gt - 13), travel = gt - 0.15 * Math.min(2, ramp) ** 2 - (ramp > 2 ? 0.4 * (ramp - 2) : 0);
    const b = (gt - 12) * 2; // 拍数：12.0s 起
    C.bridge(c, s, {
      t: travel,
      dusk: 0.5 + 0.4 * wk.seg(gt, 11, 15),
      windows: wk.seg(gt, 11.4, 14.6),
      lamp: (i) => wk.ease.cubicOut(wk.clamp((b - Math.abs(i - 4)) / 0.4)),
    });
  }

  wk.film = { dawn, machines, clock, dusk, gutter: (s) => 14 * s.u };
})();
