// 示范片视频：选片与落地页地址。视频在 waytoai.cn 的 wukong-animation 落地页展示，
// 由 tools/build-gallery-site.mjs 制作、上传到网站服务器（见 AGENTS.md），README 画廊图链到这里。
import fs from 'node:fs';
import path from 'node:path';

export const SITE_URL = 'https://waytoai.cn/wukong-animation';

/** 落地页里某个风格的示范片锚点。 */
export const filmUrl = (id) => `${SITE_URL}#style-${id}`;

/** 风格的示范片目录：取最短的一支（标准示范片 10–20 秒，更长的是示范特定做法的特例）；没有则返回 null。 */
export function pickExample(skillDir) {
  const ex = path.join(skillDir, 'examples');
  if (!fs.existsSync(ex)) return null;
  const length = (d) => JSON.parse(fs.readFileSync(path.join(ex, d, 'film.json'), 'utf8')).shots.reduce((t, s) => t + s.duration, 0);
  const films = fs.readdirSync(ex).filter((d) => fs.existsSync(path.join(ex, d, 'film.json')));
  if (!films.length) return null;
  return path.join(ex, films.reduce((a, b) => (length(b) < length(a) ? b : a)));
}
