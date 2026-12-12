/* 纸片立体书积木 —— 挂在 wk.pop 下。依赖 wk.three。
 * 一本打开的立体书：书板沿书脊翻开，纸片跟着开合角度立起来；纸片的图案画在 2D 画布上，
 * 透明处镂空，边缘留一圈白纸边；光从一侧打来，纸片在书页上投下清楚的影子。
 */
(function () {
  'use strict';
  const TH = wk.three;
  const pp = (wk.pop = {});

  pp.palette = {
    table: '#3B4A5A', table2: '#2C3846', cover: '#B5473A', cover2: '#8E3529', page: '#FBF5E8', sky: '#BFE3EA', ground: '#CFE3A9',
    tree: '#3E8E5A', tree2: '#5DAF6B', tree3: '#2F6E4A', trunk: '#7A5032', house: '#F2C46D', roof: '#D2553F', sun: '#F7B538', deer: '#B9784A', edge: '#FFFFFF', ink: '#2B2622',
  };

  /** 在 2D 画布上画一张纸片（透明底），返回可直接做贴图的画布。draw(g, w, h) 里画形状。 */
  pp.cut = function (w, h, draw, { border = 10 } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d');
    // 先画一遍粗描边的白纸边，再画图案
    const tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
    const tg = tmp.getContext('2d'); draw(tg, w, h);
    g.save(); g.filter = `drop-shadow(0 0 ${border / 2}px #fff) drop-shadow(0 0 ${border / 2}px #fff) drop-shadow(0 0 1px #fff)`; g.drawImage(tmp, 0, 0); g.restore();
    g.drawImage(tmp, 0, 0);
    return c;
  };

  /** 纸片网格：宽 w、高 h 的平面，底边中点为原点（便于沿底边立起）。 */
  pp.card = function (parent, canvas, w, h) {
    const T = TH.lib(), geo = new T.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
    const mat = new T.MeshStandardMaterial({ map: TH.texture(canvas), alphaTest: 0.5, side: T.DoubleSide, roughness: 0.95 });
    const m = new T.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true;
    const hinge = new T.Group(); hinge.add(m); parent.add(hinge);
    return hinge;
  };

  /** 立起：k 0..1，纸片从平躺（倒向 -z）转到竖直。 */
  pp.raise = function (hinge, k) { hinge.rotation.x = -(Math.PI / 2) * (1 - k); };

  /**
   * 书：右书板固定，左书板绕书脊（x = 0）翻开。open 0 合上、1 摊平。
   * 返回 { group, left, right, setOpen(k) }；纸片加到 left / right 上会跟着书板走。
   */
  pp.book = function (parent, { w = 6, d = 8, page } = {}) {
    const T = TH.lib(), P = pp.palette, g = new T.Group(); parent.add(g);
    const coverMat = TH.matte(P.cover, { roughness: 0.7 }), pageMat = page ? new T.MeshStandardMaterial({ map: TH.texture(page), roughness: 0.95 }) : TH.matte(P.page);
    const right = new T.Group(); g.add(right);
    TH.mesh(right, TH.roundedBox(w + 0.2, 0.16, d + 0.3, 0.04, 2), coverMat, [w / 2, 0.08, 0]);
    const rp = TH.mesh(right, new T.BoxGeometry(w, 0.06, d), [TH.matte(P.page), TH.matte(P.page), pageMat, TH.matte(P.page), TH.matte(P.page), TH.matte(P.page)], [w / 2, 0.19, 0]);
    const pivot = new T.Group(); g.add(pivot);
    const left = new T.Group(); pivot.add(left);
    TH.mesh(left, TH.roundedBox(w + 0.2, 0.16, d + 0.3, 0.04, 2), coverMat, [-w / 2, 0.08, 0]);
    TH.mesh(left, new T.BoxGeometry(w, 0.06, d), TH.matte(P.page), [-w / 2, 0.19, 0]);
    void rp;
    return { group: g, left, right, pivot, setOpen(k) { pivot.rotation.z = -(Math.PI * 0.995) * (1 - k); pivot.position.y = 0.22 * (1 - k); } };
  };

  /** 书页上的画：天空到草地的渐变，远处几道山影。 */
  pp.pageArt = function (w = 512, h = 680) {
    const P = pp.palette, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, P.sky); gr.addColorStop(0.55, '#E4F2E8'); gr.addColorStop(0.56, P.ground); gr.addColorStop(1, '#B8D68E');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(62,142,90,0.25)';
    g.beginPath(); g.moveTo(0, h * 0.56); for (let x = 0; x <= w; x += 32) g.lineTo(x, h * 0.56 - 30 - 25 * Math.sin(x * 0.02)); g.lineTo(w, h * 0.56); g.fill();
    return c;
  };

  /** 一棵纸片树（三层三角）。 */
  pp.treeArt = function (seed = 1) {
    const P = pp.palette, r = wk.rng(seed);
    return pp.cut(256, 384, (g, w, h) => {
      g.fillStyle = P.trunk; g.fillRect(w / 2 - 14, h * 0.78, 28, h * 0.22);
      [[0.78, 0.46, P.tree3], [0.58, 0.4, P.tree], [0.38, 0.32, P.tree2]].forEach(([y, s, c]) => { g.fillStyle = c; g.beginPath(); g.moveTo(w / 2, (y - 0.36) * h); g.lineTo(w / 2 + s * w, y * h + r() * 6); g.lineTo(w / 2 - s * w, y * h + r() * 6); g.closePath(); g.fill(); });
    });
  };
  /** 小屋。 */
  pp.houseArt = function () {
    const P = pp.palette;
    return pp.cut(384, 320, (g, w, h) => {
      g.fillStyle = P.house; g.fillRect(w * 0.15, h * 0.42, w * 0.7, h * 0.58);
      g.fillStyle = P.roof; g.beginPath(); g.moveTo(w * 0.06, h * 0.46); g.lineTo(w / 2, h * 0.08); g.lineTo(w * 0.94, h * 0.46); g.closePath(); g.fill();
      g.fillStyle = '#7A5032'; g.fillRect(w * 0.42, h * 0.66, w * 0.16, h * 0.34);
      g.fillStyle = '#8FC9E6'; g.fillRect(w * 0.22, h * 0.56, w * 0.13, h * 0.13); g.fillRect(w * 0.65, h * 0.56, w * 0.13, h * 0.13);
    });
  };
  /** 太阳（拉条上的圆片）。 */
  pp.sunArt = function () {
    const P = pp.palette;
    return pp.cut(256, 256, (g, w, h) => {
      g.fillStyle = P.sun; g.beginPath(); g.arc(w / 2, h / 2, w * 0.3, 0, Math.PI * 2); g.fill();
      g.strokeStyle = P.sun; g.lineWidth = 12; g.lineCap = 'round';
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * w * 0.36, h / 2 + Math.sin(a) * w * 0.36); g.lineTo(w / 2 + Math.cos(a) * w * 0.46, h / 2 + Math.sin(a) * w * 0.46); g.stroke(); }
    });
  };
  /** 小鹿。 */
  pp.deerArt = function () {
    const P = pp.palette;
    return pp.cut(320, 320, (g, w, h) => {
      g.fillStyle = P.deer;
      g.beginPath(); g.ellipse(w * 0.45, h * 0.55, w * 0.26, h * 0.13, 0, 0, Math.PI * 2); g.fill();
      for (const x of [0.28, 0.36, 0.55, 0.63]) g.fillRect(w * x, h * 0.6, w * 0.05, h * 0.36);
      g.beginPath(); g.moveTo(w * 0.62, h * 0.5); g.lineTo(w * 0.74, h * 0.26); g.lineTo(w * 0.82, h * 0.3); g.lineTo(w * 0.72, h * 0.55); g.fill();
      g.beginPath(); g.ellipse(w * 0.8, h * 0.26, w * 0.09, h * 0.06, -0.4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#7A5032'; g.lineWidth = 7; g.lineCap = 'round';
      g.beginPath(); g.moveTo(w * 0.78, h * 0.2); g.lineTo(w * 0.74, h * 0.06); g.moveTo(w * 0.76, h * 0.12); g.lineTo(w * 0.68, h * 0.08); g.moveTo(w * 0.83, h * 0.2); g.lineTo(w * 0.88, h * 0.07); g.stroke();
      g.fillStyle = '#FFF'; for (const [x, y] of [[0.4, 0.5], [0.5, 0.53], [0.45, 0.6]]) { g.beginPath(); g.arc(w * x, h * y, 6, 0, Math.PI * 2); g.fill(); }
    });
  };
  /** 片名横幅纸片。 */
  pp.bannerArt = function (title, sub) {
    const P = pp.palette;
    return pp.cut(1024, 560, (g, w, h) => {
      g.fillStyle = '#7A5032'; g.fillRect(150, 230, 26, h - 240); g.fillRect(w - 176, 230, 26, h - 240);
      g.fillStyle = P.cover; g.beginPath(); g.moveTo(40, 30); g.lineTo(w - 40, 30); g.lineTo(w - 90, 150); g.lineTo(w - 40, 270); g.lineTo(40, 270); g.lineTo(90, 150); g.closePath(); g.fill();
      g.fillStyle = P.page; g.font = wk.font('Noto Sans SC', 116, '900'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '12px';
      g.fillText(title, w / 2, 128);
      g.font = wk.font('Inter', 32, '800'); g.letterSpacing = '6px'; g.fillStyle = '#FFE2C8'; g.fillText(sub, w / 2, 222);
    }, { border: 14 });
  };

  /** 背景：深色桌面的竖向渐变。 */
  pp.backdrop = function (ctx, s) {
    const g = ctx.createRadialGradient(s.W / 2, s.H * 0.55, 0, s.W / 2, s.H * 0.55, Math.max(s.W, s.H) * 0.7);
    g.addColorStop(0, pp.palette.table); g.addColorStop(1, pp.palette.table2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, s.W, s.H);
  };
})();
