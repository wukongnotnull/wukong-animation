// s03 —— 落下、灯光：灯塔搭起，塔顶的灯亮了
wk.shot({ render(ctx, t, s) { wk.film.draw(ctx, s, wk.film.camAt(s.gt)); } });
