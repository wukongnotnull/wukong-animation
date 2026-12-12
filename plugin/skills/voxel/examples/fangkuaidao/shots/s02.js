// s02 —— 落下、环绕：树一格一格长出来，相机推近绕岛
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.camAt(s.gt)); } });
