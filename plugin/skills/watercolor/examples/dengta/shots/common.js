// 全片同一张水彩：海边灯塔。各部分的形与"画到哪一步"。
(function () {
  const V = wk.watercolor, W8 = wk.wet, P = wk.watercolor.palette;
  function parts(s) {
    const W = s.W, H = s.H, u = s.u;
    return {
      head: V.headland({ x0: 0.52 * W, x1: 1.04 * W, y: 0.565 * H, h: 0.11 * H }),
      rock: V.rock({ x: 0.22 * W, y: 0.88 * H, w: 0.44 * W, h: 0.2 * H, seed: 5 }),
      rock2: V.rock({ x: 0.48 * W, y: 0.92 * H, w: 0.14 * W, h: 0.06 * H, seed: 8 }),
      lh: V.lighthouse({ x: 0.23 * W, y: 0.71 * H, h: 0.56 * H }),
      boat: V.boat({ x: 0.7 * W, y: 0.67 * H, S: 48 * u }),
      sea: [[0, 0.56 * H], [W, 0.56 * H], [W, H], [0, H]],
    };
  }
  wk.film = {
    views(s) {
      return {
        full: { cx: s.W / 2, cy: s.H / 2, zoom: 1 },
        tower: { cx: 0.26 * s.W, cy: 0.52 * s.H, zoom: 1.8 },
        sea: { cx: 0.62 * s.W, cy: 0.64 * s.H, zoom: 1.5 },
      };
    },
    blend: W8.blendView,
    /** st: { sketch, sky, sea, head, rock, tower, bands, shade, lantern, boat, lift, gulls, glow } */
    scene(ctx, s, v, st) {
      const O = parts(s), u = s.u, W = s.W, H = s.H, view = W8.view(s, v);
      V.paper(ctx, s);
      ctx.save();
      view(ctx);
      if (st.sketch > 0) {
        V.sketch(ctx, [[0, 0.565 * H], [W, 0.565 * H]], { u, progress: st.sketch });
        V.sketch(ctx, [...O.lh.outline], { u, progress: st.sketch });
        V.sketch(ctx, O.rock.body.slice(0, 9), { u, progress: st.sketch });
        V.sketch(ctx, O.head.slice(0, 21), { u, progress: st.sketch, alpha: 0.3 });
      }
      ctx.restore();
      if (st.sky > 0) W8.gradient(ctx, s, { x: -0.2 * W, y: -0.2 * H, w: 1.4 * W, h: 0.8 * H, colors: [P.cerulean, '#9CC7DE', '#F0C9A8'], alpha: 0.75, progress: st.sky, view, seed: 3, exclude: [O.lh.tower, O.lh.lantern, O.lh.dome] });
      if (st.sea > 0) W8.gradient(ctx, s, { x: -0.2 * W, y: 0.56 * H, w: 1.4 * W, h: 0.6 * H, colors: [P.teal, P.ultramarine], alpha: 0.7, progress: st.sea, view, seed: 4, exclude: [O.rock.body, O.rock2.body, O.lh.tower, O.boat.sail, O.boat.sail2] });
      if (st.head > 0) {
        W8.wash(ctx, s, O.head, { color: P.sap, color2: P.payne, alpha: 0.55, progress: st.head, from: [0.75 * W, 0.5 * H], soft: 6 * u, view, seed: 11 });
      }
      if (st.lift > 0) {
        ctx.save();
        view(ctx);
        ctx.globalAlpha = 0.6 * st.lift;
        ctx.strokeStyle = P.paper;
        ctx.lineCap = 'round';
        const r = wk.rng(7);
        for (let i = 0; i < 26; i++) {
          const y = (0.6 + r() * 0.36) * H, x = r() * W, len = r.range(30, 120) * u * (y / H);
          ctx.lineWidth = r.range(2, 5) * u;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + len * wk.ease.sineOut(st.lift), y + r.range(-2, 2) * u);
          ctx.stroke();
        }
        ctx.restore();
      }
      if (st.boat > 0) {
        W8.wash(ctx, s, O.boat.hull, { color: P.sienna, alpha: 0.8, progress: st.boat, wobble: 2 * u, view, seed: 21 });
        W8.wash(ctx, s, O.boat.sail, { color: P.rose, alpha: 0.35, progress: wk.seg(st.boat, 0.2, 1), wobble: 2 * u, edge: 0.7, view, seed: 22 });
        W8.wash(ctx, s, O.boat.sail2, { color: P.ochre, alpha: 0.3, progress: wk.seg(st.boat, 0.3, 1), wobble: 2 * u, view, seed: 23 });
        ctx.save(); view(ctx); V.dryBrush(ctx, O.boat.mast, { color: P.payne, width: 3 * u, progress: st.boat, dry: 0.2, seed: 24 }); ctx.restore();
      }
      if (st.rock > 0) {
        W8.wash(ctx, s, O.rock.body, { color: P.ochre, color2: P.sienna, alpha: 0.65, progress: st.rock, from: [0.15 * W, 0.75 * H], view, seed: 31 });
        W8.wash(ctx, s, O.rock.shadow, { color: P.payne, alpha: 0.45, progress: wk.seg(st.rock, 0.4, 1), soft: 8 * u, view, seed: 32 });
        W8.wash(ctx, s, O.rock2.body, { color: P.sienna, color2: P.payne, alpha: 0.6, progress: st.rock, view, seed: 33 });
        ctx.save(); view(ctx);
        O.rock.cracks.forEach((c, i) => V.dryBrush(ctx, c, { color: P.payne, width: 4 * u, progress: wk.seg(st.rock, 0.6, 1), seed: 40 + i }));
        ctx.restore();
      }
      if (st.tower > 0) W8.wash(ctx, s, O.lh.tower, { color: '#E9E2D4', alpha: 0.5, progress: st.tower, wobble: 2 * u, edge: 0.6, granulate: 0.1, view, seed: 51 });
      if (st.bands > 0) O.lh.bands.forEach((b, i) => W8.wash(ctx, s, b, { color: P.rose, alpha: 0.85, progress: wk.stagger(st.bands, i, 2, 0, 1, 0.4), wobble: 2 * u, view, seed: 52 + i }));
      if (st.shade > 0) W8.wash(ctx, s, O.lh.shade, { color: P.ultramarine, alpha: 0.3, progress: st.shade, wobble: 2 * u, soft: 4 * u, view, seed: 55 });
      if (st.lantern > 0) {
        W8.wash(ctx, s, O.lh.gallery, { color: P.payne, alpha: 0.8, progress: st.lantern, wobble: 1.5 * u, view, seed: 56 });
        W8.wash(ctx, s, O.lh.lantern, { color: P.ochre, alpha: 0.6, progress: st.lantern, wobble: 1.5 * u, view, seed: 57 });
        W8.wash(ctx, s, O.lh.dome, { color: P.rose, color2: P.payne, alpha: 0.85, progress: st.lantern, wobble: 1.5 * u, view, seed: 58 });
      }
      ctx.save();
      view(ctx);
      if (st.glow > 0) V.glow(ctx, ...O.lh.light, 110 * u, st.glow);
      if (st.gulls > 0) for (let i = 0; i < 4; i++) {
        const x = (0.42 + i * 0.07 + 0.012 * s.gt) * W, y = (0.22 + (i % 2) * 0.06) * H + Math.sin(s.gt + i) * 8 * u;
        ctx.save(); ctx.globalAlpha = st.gulls; V.gull(ctx, x, y, (20 - i * 2) * u, s.gt * 1.6 + i * 0.4, u); ctx.restore();
      }
      ctx.restore();
    },
  };
})();
