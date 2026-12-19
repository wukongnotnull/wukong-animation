// ffmpeg / ffprobe 的薄封装。
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';

export function hasFfmpeg() {
  return spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0;
}

let drawtextCache = null;

/** 当前 ffmpeg 是否带 drawtext 滤镜（依赖 freetype，Homebrew 默认构建不带）。 */
export function hasDrawtext() {
  if (process.env.WKA_NO_DRAWTEXT) return false; // 测试用：模拟不带 drawtext 的 ffmpeg
  if (drawtextCache === null) {
    const r = spawnSync('ffmpeg', ['-hide_banner', '-filters'], { encoding: 'utf8' });
    drawtextCache = /\sdrawtext\s/.test(r.stdout || '');
  }
  return drawtextCache;
}

/** drawtext 文字标注滤镜片段（以逗号开头）；ffmpeg 不带 drawtext 时返回空串，只是不加标注。 */
export function drawLabel(text, { x = 10, y = 10, size = 20, box = 0.5 } = {}) {
  if (!hasDrawtext()) return '';
  return `,drawtext=text='${text}':x=${x}:y=${y}:fontsize=${size}:fontcolor=white:box=1:boxcolor=black@${box}`;
}

/** 运行 ffmpeg 直到结束；失败时抛出带 stderr 尾部的错误。 */
export function run(args, { input } = {}) {
  return new Promise((resolve, reject) => {
    const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
      stdio: [input ? 'pipe' : 'ignore', 'ignore', 'pipe'],
    });
    let err = '';
    p.stderr.on('data', (d) => (err += d));
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg 失败 (${code}): ${err.slice(-800)}`))));
    if (input) input(p.stdin);
  });
}

/** 启动一个从 stdin 读图片流的编码进程，返回 { write(buf), end(), abort() }。abort 会杀掉进程并等它退出。 */
export function openImagePipe(args) {
  const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], {
    stdio: ['pipe', 'ignore', 'pipe'],
  });
  let err = '';
  p.stderr.on('data', (d) => (err += d));
  let pipeErr = null;
  p.stdin.on('error', (e) => (pipeErr = e));
  const done = new Promise((resolve, reject) => {
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg 失败 (${code}): ${err.slice(-800)}`))));
  });
  // ffmpeg 中途退出时，错误由 write / end 报给调用方；这里先挂上处理器，避免变成未处理的 rejection 直接崩进程
  done.catch(() => {});
  return {
    write: (buf) =>
      new Promise((resolve, reject) => {
        if (pipeErr) return reject(pipeErr);
        if (p.stdin.write(buf)) return resolve();
        p.stdin.once('drain', resolve);
        done.then(resolve, reject); // 进程中途退出就不会再有 drain，别一直等
      }),
    end: async () => {
      p.stdin.end();
      await done;
    },
    abort: async () => {
      if (p.exitCode === null && p.signalCode === null) p.kill('SIGKILL');
      await done.catch(() => {});
    },
  };
}

export function probeDuration(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], {
    encoding: 'utf8',
  });
  return parseFloat(r.stdout) || 0;
}

/** 第一条音轨的时长（秒）；没有音轨时为 0。 */
export function probeAudioDuration(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', file], {
    encoding: 'utf8',
  });
  return parseFloat(r.stdout) || 0;
}

/** 拼接前由调用方核对片段；量化PTS并按最大重排深度生成单调DTS，保持B帧顺序和全部视频帧。 */
export async function concatVideo(segments, { fps, list, out }) {
  fs.writeFileSync(list, segments.map(file => `file '${file.replace(/'/g, "'\\''")}'`).join('\n'));
  // concat demuxer 的 duration 精度为微秒。90kHz轨道逐镜累加后会出现数个tick的偏移。
  const delay = Math.max(0,...[...new Set(segments)].map(file=>{
    const r=spawnSync('ffprobe',['-v','error','-select_streams','v:0','-show_entries','stream=has_b_frames','-of','json',file],{encoding:'utf8'});
    if(r.status!==0) throw new Error(`无法读取B帧重排深度：${file}`);
    const depth=JSON.parse(r.stdout).streams?.[0]?.has_b_frames;
    if(!Number.isInteger(depth)) throw new Error(`缺少B帧重排信息：${file}`);
    return depth;
  }));
  const grid = `TB*${fps}`;
  // -f mp4 显式指定：镜内组装的中间产物是 .part 结尾，不能靠扩展名推断（issue #205）
  await run(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy',
    '-bsf:v', `setts=pts=round(PTS*${grid})/(${grid}):dts=(N-${delay})/(${grid}):duration=1/(${grid})`, '-f', 'mp4', out]);
}

/** 仅引擎生成混音的量化安全尾隙：编码时补静音，不改原文件或掩盖更大的音频短缺。 */
export function generatedMixPadding(audio, duration, fps) {
  if (!/[\\/]\.cache[\\/]mix\.wav$/.test(audio)) return [];
  const gap=duration-probeDuration(audio);
  if(gap>0.5/fps+1/48000) return [];
  // 等长边界对 -shortest 不稳：至少多一个 AAC frame，让复制视频成为限制流。
  const pad=gap+1025/48000;
  if(pad<=0) return [];
  return ['-af',`apad=pad_dur=${pad}`];
}
