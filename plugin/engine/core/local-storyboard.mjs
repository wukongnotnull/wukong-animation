// 第 7 道「预览局部分镜」的记录与核对：只读文件，不渲染、不依赖编排模块。
import fs from 'node:fs';
import path from 'node:path';
import { readJson } from './evidence.mjs';
import { REVIEW_DIR } from './layout.mjs';

export const LOCAL_STORYBOARD_SECTION = '局部分镜';
export const LOCAL_STORYBOARD_DIR = `${REVIEW_DIR}/${LOCAL_STORYBOARD_SECTION}`;
export const LOCAL_STORYBOARD_CHECK = `${LOCAL_STORYBOARD_DIR}/局部分镜检查.json`;
export const LOCAL_STORYBOARD_RECORD = '.wka/local-storyboard.json';

/** 样片在片目录内的相对路径。 */
export const localStoryboardFile = shotId => `${LOCAL_STORYBOARD_DIR}/${shotId}.mp4`;

/** 选镜参数：去空格、去重，至少一镜。 */
export function parseLocalStoryboardShots(value) {
  const shots = [...new Set(String(value ?? '').split(',').map(s => s.trim()).filter(Boolean))];
  if (!shots.length) throw new Error('预览局部分镜需要用 --only 指定镜号，例如 --only s01,s03');
  return shots;
}

export function readLocalStoryboard(dir) {
  const record = readJson(path.join(path.resolve(dir), LOCAL_STORYBOARD_RECORD));
  if (!record || !Array.isArray(record.shots) || !record.shots.length) return null;
  return record;
}

/** 正式交付文件：每镜样片和检查结果（相对片目录）。 */
export function localStoryboardDeliverables(record) {
  if (!record) return [];
  return [...record.shots.map(s => s.file), LOCAL_STORYBOARD_CHECK];
}

/**
 * 签批第 7 道前的核对。currentHashes 为当前每镜哈希（由调用方计算），用来判断样片是否过期。
 * @returns {{ok:boolean, errors:string[], record:object|null}}
 */
export function checkLocalStoryboard(dir, currentHashes) {
  dir = path.resolve(dir);
  const record = readLocalStoryboard(dir);
  if (!record) return { ok: false, errors: ['还没有局部分镜样片，请先运行 wka storyboard-preview <片目录> --only <镜号>'], record };
  const errors = [];
  const check = readJson(path.join(dir, LOCAL_STORYBOARD_CHECK));
  if (!check) errors.push('缺少局部分镜检查结果，请重新运行 wka storyboard-preview');
  else if (!check.ok) errors.push(`局部分镜检查未通过：${(check.errors || []).join('；') || '见检查结果'}`);
  for (const shot of record.shots) {
    if (!fs.existsSync(path.join(dir, shot.file))) errors.push(`局部分镜样片缺失：${shot.file}`);
    if (!(shot.id in currentHashes)) errors.push(`镜头 ${shot.id} 已不在影片里，请重新挑选并生成局部分镜`);
    else if (currentHashes[shot.id] !== shot.hash) errors.push(`镜头 ${shot.id} 在生成样片后有改动，请重新运行 wka storyboard-preview`);
  }
  return { ok: !errors.length, errors, record };
}
