// s02 —— 工程师、漏液管子（拍两下、晃动、接头鼓起）、对白气泡
wk.shot({ render(ctx, t, s) { const g = s.gt - t; wk.film.scene(ctx, s, wk.film.views(s).mid, { pat1: g + s.cueIn('拍一'), pat2: g + s.cueIn('拍二') }, { say: '没事！小问题。', sayAt: [6.2, 7.85], sayWho: 'eng' }); } });
