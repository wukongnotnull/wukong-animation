// 每个镜头的外壳（打包进页面）：注入字体、等字体就绪再出第一帧，再交给风格的 ShotRoot（若有）和镜头组件。
import React, { useEffect, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';

const PREFIX = /wka-static:([^')]+)/g;

/** 声音同步点（film.json 的 cues，全片时间）→ 相对本镜头的秒数，与 browser 管线的 s.cueIn / s.cueOut 一致。 */
/** 按帧取整的同步点：逐词与配乐节拍。 */
const FRAME_CUE = /^(word|beat|bar|section|hit):/;
function cueOf(s, name, i) {
  const c = s.cues[name];
  if (!c) throw new Error(`没有声音同步点 "${name}"。已有：${Object.keys(s.cues).join('、') || '（无）'}。先运行 wka soundtrack`);
  return c[i] - (FRAME_CUE.test(name) ? s.renderStart : s.start);
}

/**
 * @param {{ Shot: Function, Wrap?: Function, s: object, dur: number, fontCss: string }} props
 */
export function WkaShot({ Shot, Wrap, s, dur, fontCss }) {
  const css = fontCss.replace(PREFIX, (_, p) => staticFile(p));
  const [handle] = useState(() => delayRender('等字体就绪'));
  useEffect(() => {
    const families = [...css.matchAll(/font-family:'([^']+)'/g)].map((m) => m[1]);
    Promise.all(families.map((f) => document.fonts.load(`48px '${f}'`, '永字八法Aa').catch(() => {})))
      .then(() => document.fonts.ready)
      .then(() => continueRender(handle));
  }, []);
  const cueFrame = (name) => {
    if (!FRAME_CUE.test(name) || !Object.hasOwn(s.wordFrames || {}, name)) throw new Error(`没有同步帧 ${name}：词用 word:，配乐节拍用 beat: / bar: / section: / hit:，请检查词表或节奏标注`);
    return s.wordFrames[name];
  };
  const shot = { ...s, cueFrame, cueIn: (name) => cueOf(s, name, 0), cueOut: (name) => cueOf(s, name, 1) };
  const inner = <Shot dur={dur} s={shot} />;
  return (
    <>
      <style>{css}</style>
      {Wrap ? <Wrap dur={dur} s={shot}>{inner}</Wrap> : inner}
    </>
  );
}
