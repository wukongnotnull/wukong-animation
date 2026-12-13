// 示范片视频画廊页（GitHub Pages）的选片、页面生成与体积检查。
// 由 tools/build-gallery-site.mjs、tools/publish-gallery-site.mjs 和 tools/build-catalog.mjs 使用。
import fs from 'node:fs';
import path from 'node:path';

export const SITE_URL = 'https://wukongnotnull.github.io/wukong-animation/';
const REPO_URL = 'https://github.com/wukongnotnull/wukong-animation';
const MB = 1024 * 1024;
const FILE_MAX = 100 * MB; // GitHub 单文件上限
const SITE_MAX = 1024 * MB; // GitHub Pages 站点体积上限

/** 风格的示范片目录：取最短的一支（标准示范片 10–20 秒，更长的是示范特定做法的特例）；没有则返回 null。 */
export function pickExample(skillDir) {
  const ex = path.join(skillDir, 'examples');
  if (!fs.existsSync(ex)) return null;
  const length = (d) => JSON.parse(fs.readFileSync(path.join(ex, d, 'film.json'), 'utf8')).shots.reduce((t, s) => t + s.duration, 0);
  const films = fs.readdirSync(ex).filter((d) => fs.existsSync(path.join(ex, d, 'film.json')));
  if (!films.length) return null;
  return path.join(ex, films.reduce((a, b) => (length(b) < length(a) ? b : a)));
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** 画廊页 HTML。styles 为要展示的风格（id、order、name、category），categories 为 catalog 的分类表。 */
export function renderPage({ categories, styles }) {
  const groups = Object.entries(categories)
    .map(([cat, name]) => ({ cat, name, items: styles.filter((s) => s.category === cat).sort((a, b) => a.order - b.order) }))
    .filter((g) => g.items.length);
  const nav = groups.map((g) => `<a href="#cat-${esc(g.cat)}">${esc(g.name)}</a>`).join('');
  const sections = groups.map((g) => `<section id="cat-${esc(g.cat)}">
<h2>${esc(g.name)} <small>${g.items.length}</small></h2>
<div class="grid">
${g.items.map((s) => `<figure id="${esc(s.id)}"><video controls preload="none" poster="posters/${esc(s.id)}.jpg" src="videos/${esc(s.id)}.mp4"></video><figcaption><a href="#${esc(s.id)}">${esc(s.name)}</a></figcaption></figure>`).join('\n')}
</div>
</section>`).join('\n');
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>wukong-animation 示范片</title>
<style>
:root { color-scheme: dark; }
body { margin: 0; padding: 0 24px 64px; background: #111; color: #eee; font: 16px/1.6 -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; }
header, section { max-width: 1400px; margin: 0 auto; }
h1 { margin: 32px 0 4px; font-size: 28px; }
h2 { margin: 48px 0 16px; font-size: 20px; }
h2 small { color: #888; font-weight: normal; }
a { color: #f5b942; text-decoration: none; }
a:hover { text-decoration: underline; }
nav { position: sticky; top: 0; z-index: 1; display: flex; flex-wrap: wrap; gap: 4px 20px; margin: 0 -24px; padding: 12px 24px; background: #111e; backdrop-filter: blur(8px); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 20px; }
figure { margin: 0; scroll-margin-top: 64px; }
figure:target video { outline: 2px solid #f5b942; }
video { display: block; width: 100%; aspect-ratio: 16 / 9; background: #000; border-radius: 6px; }
figcaption { margin-top: 6px; }
figcaption a { color: inherit; }
</style>
</head>
<body>
<header>
<h1>wukong-animation 示范片</h1>
<p>${styles.length} 种风格，每种一支用代码逐帧制作的示范片。源文件在 <a href="${REPO_URL}">GitHub 仓库</a>的 <code>plugin/skills/&lt;风格&gt;/examples/</code>。</p>
</header>
<nav>${nav}</nav>
${sections}
</body>
</html>
`;
}

/** 按 GitHub Pages 限制检查站点文件（name、size 字节），返回问题清单。 */
export function siteProblems(files) {
  const problems = files.filter((f) => f.size > FILE_MAX).map((f) => `${f.name} 有 ${(f.size / MB).toFixed(1)} MB，超过单文件 100 MB 上限`);
  const total = files.reduce((t, f) => t + f.size, 0);
  if (total > SITE_MAX) problems.push(`站点共 ${(total / MB).toFixed(0)} MB，超过 GitHub Pages 1 GB 上限`);
  return problems;
}

/** 站点目录里的全部文件（name 为相对路径）。 */
export function siteFiles(dir) {
  return fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => {
      const file = path.join(e.parentPath, e.name);
      return { name: path.relative(dir, file), size: fs.statSync(file).size };
    });
}
