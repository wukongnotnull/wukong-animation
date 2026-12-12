// s01 —— 落下：海面上方块一层层落下，搭出小岛
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.camAt(s.gt)); } });
