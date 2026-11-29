// 词锚点的来源与定位；旧逐字点始终只作为估算使用。
import fs from 'node:fs';
import { reviewFile } from './layout.mjs';
import path from 'node:path';
import crypto from 'node:crypto';
import { validate } from './validate.mjs';
import { countChars } from './spoken-text.mjs';
import { usedCueNames } from './cues.mjs';
import { run, probeDuration } from './ffmpeg.mjs';
import { wordTimelineCues, WORD_CUE } from '../audio/word-timeline.mjs';
import { musicTimelineCues } from '../audio/music.mjs';

/** 配乐节拍同步点：beat:N、bar:N、section:名、hit:名。 */
export const MUSIC_CUE = /^(beat|bar|section|hit):[\p{L}\p{N}_-]+$/u;

const hash = value => crypto.createHash('sha256').update(value).digest('hex');
const fileHash = file => hash(fs.readFileSync(file));
const sourceFile = ctx => path.join(ctx.filmDir,'.wka','voice-sources.json');
const voiceName = (v,i) => v.cue || `vo${i+1}`;
const requestHash = (audio,v) => hash(JSON.stringify({source:audio.voice_source || ((audio.voices || []).some(v=>v.file)?'user':'none'),text:v.text,voice:v.voice,rate:v.rate,pitch:v.pitch,file:v.file,kind:v.kind || 'vo'}));
function atomic(file,data) {
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file+'.tmp',JSON.stringify(data,null,2)+'\n');
  fs.renameSync(file+'.tmp',file);
}

export function writeVoiceSources(ctx,items) {
  const audio=ctx.film.audio || {}, voices={};
  if(audio.voice_source!=='none') (audio.voices || []).forEach((v,i)=>{
    const item=items[i];
    if(!item?.file || !item.duration || !fs.existsSync(item.file)) return;
    voices[voiceName(v,i)]={file:path.relative(ctx.filmDir,item.file),audio_sha256:fileHash(item.file),text_sha256:hash(v.text || ''),request_sha256:requestHash(audio,v),at:v.at,duration:item.duration};
  });
  atomic(sourceFile(ctx),{version:1,voices});
}

function matches(text,needle) {
  const out=[];
  for(let from=0;;) {
    const at=text.indexOf(needle,from);
    if(at<0) return out;
    out.push(at);from=at+1;
  }
}

function resolveSyncPoints(ctx) {
  const file=path.join(ctx.filmDir,'sync-points.json');
  if(!fs.existsSync(file)) return {cues:{},evidence:{},points:[]};
  const data=JSON.parse(fs.readFileSync(file,'utf8'));
  const errors=validate('sync-points',data,'sync-points.json');
  if(errors.length) throw new Error(errors.join('\n'));
  let sources={};
  try {const saved=JSON.parse(fs.readFileSync(sourceFile(ctx),'utf8'));if(saved.version===1) sources=saved.voices || {};} catch { /* 缺失/损坏的来源不能验证测量 */ }
  const seen=new Set(), cues={}, evidence={};
  for(const p of data.points) {
    const label=`sync-points.json ${p.id}`, key='word:'+p.id;
    if(seen.has(p.id) || Object.hasOwn(ctx.film.cues || {},key)) throw new Error(`${label}：重复 id 或 cue 冲突`);
    seen.add(p.id);
    const audio=ctx.film.audio || {};
    const voice=(audio.voices || []).find((v,i)=>voiceName(v,i)===p.voice);
    if(!voice || audio.voice_source==='none') throw new Error(`${label}：找不到人声 ${p.voice}`);
    const found=matches(voice.text,p.text);
    if(!found.length || (found.length>1 && p.occurrence===undefined) || (p.occurrence || 1)>found.length) throw new Error(`${label}：词不存在或 occurrence 缺失/越界`);
    const at=found[(p.occurrence || 1)-1];
    const measured=p.method!=='estimated';
    if(measured && (!p.source || !p.range || !p.evidence?.trim())) throw new Error(`${label}：测量缺少 source/range/evidence`);
    if(p.range && (p.range.length!==2 || !p.range.every(Number.isFinite) || p.range[0]<0 || p.range[1]<=p.range[0])) throw new Error(`${label}：无效 range`);
    if(p.method==='aligned' && !fs.existsSync(path.resolve(ctx.filmDir,p.evidence))) throw new Error(`${label}：缺少本地对齐证据文件`);
    const source=sources[p.voice];
    let fresh=false,observedAudio=null;
    if(source && Number.isFinite(source.at) && Number.isFinite(source.duration) && source.duration>0 && source.request_sha256===requestHash(audio,voice) && source.text_sha256===hash(voice.text || '')) {
      try {observedAudio=fileHash(path.resolve(ctx.filmDir,source.file));fresh=observedAudio===source.audio_sha256;} catch { /* 旧音频丢失 */ }
    }
    const measurementValid=measured && fresh && p.source.audio_sha256===source.audio_sha256 && p.source.text_sha256===source.text_sha256;
    const mixCurrent=fresh && source.at===voice.at;
    const verified=measurementValid && mixCurrent;
    if(measurementValid && p.range[1]>source.duration+0.001) throw new Error(`${label}：range 超出人声音频时长`);
    let range;
    if(measurementValid) range=p.range;
    else {
      const first=countChars(voice.text.slice(0,at)), size=countChars(p.text), total=countChars(voice.text);
      if(!size || !total) throw new Error(`${label}：词没有可计时字符`);
      const raw=ctx.film.cues || {};
      const begin=raw[`${p.voice}#${first+1}`], end=raw[`${p.voice}#${first+size}`];
      if(fresh && begin && end) range=[begin[0]-source.at,end[1]-source.at];
      else {
        const recording=voice.file && path.resolve(ctx.filmDir,voice.file);
        const duration=recording && fs.existsSync(recording) ? probeDuration(recording) : 0;
        const span=duration || (fresh?source.duration:Math.max(0.6,total/3.6));
        range=[span*first/total,span*(first+size)/total];
      }
    }
    cues[key]=range.map(t=>voice.at+t);
    evidence[key]={id:p.id,voice:p.voice,text:p.text,occurrence:p.occurrence || 1,matchedIndex:at,method:measurementValid?p.method:'estimated',verified,mixCurrent,
      reason:verified?'来源匹配；声学准确性仍需听审':measurementValid?'原始词标注有效，但声轨位置已变，请重新运行 wka soundtrack':measured?'旧测量失效或缺少当前人声来源，已按当前输入重新估算':'按停顿/字数估算，不是词首实测',
      source: fresh?source:null, input_sha256:hash(JSON.stringify({request:requestHash(audio,voice),audio:observedAudio,point:p,alignment:p.method==='aligned'?fileHash(path.resolve(ctx.filmDir,p.evidence)):null})), evidence:p.evidence || null};
  }
  return {cues,evidence,points:data.points};
}

export function resolveWordSync(ctx) {
  const points=resolveSyncPoints(ctx), timeline=wordTimelineCues(ctx), music=musicTimelineCues(ctx.filmDir);
  return {...points,cues:{...music.cues,...timeline.cues,...points.cues},evidence:{...timeline.evidence,...points.evidence},timeline,music};
}

/** fps 滤镜的近邻采样：输出 j 取原生 ceil((j+.5)*native/output)-1 帧。 */
export function wordFrame(point,shot,{fps,nativeFps=fps,remotion=false}) {
  const target=Math.round(point.in*fps)-shot.startFrame;
  if(target<0 || target>=shot.frames) return {frame:Math.round(target*nativeFps/fps),outputFrame:target,valid:false,reason:'词首不在当前镜头可呈现范围内'};
  let frame=target;
  if(remotion && fps!==nativeFps) {
    const sample=j=>Math.min(shot.nativeFrames-1,Math.ceil((j+0.5)*nativeFps/fps)-1);
    frame=target===0?0:sample(target-1)+1;
    if(sample(target)<frame) return {frame,outputFrame:target,valid:false,reason:'镜尾重复帧无法定位该词首'};
  }
  return {frame,outputFrame:target,globalFrame:shot.startFrame+target,valid:true};
}

export function prepareWordShots(job) {
  const resolved=resolveWordSync(job);
  const film={...job.film,cues:{...job.film.cues,...resolved.cues}};
  const shots=job.shots.map(shot=>{
    const files=[shot.path,...job.styleScripts,...job.filmScripts];
    const used=usedCueNames(files.filter(f=>fs.existsSync(f)).map(f=>fs.readFileSync(f,'utf8')));
    for(const name of used || []) {
      if(MUSIC_CUE.test(name) && !Object.hasOwn(resolved.cues,name)) throw new Error(`镜头 ${shot.id} 用到的节拍同步点 ${name} 不可用：${resolved.music.unavailable || '节奏标注里没有这个同步点，请查看 review/配乐/节奏标注.md'}`);
      const voice=name.match(WORD_CUE)?.[1];
      if(!voice || Object.hasOwn(resolved.cues,name)) continue;
      const known=resolved.timeline.unavailable;
      throw new Error(`镜头 ${shot.id} 用到的词 ${name} 不可用：${known[name] || known[voice] || '词表里没有这个序号，请查看 review/台词/逐词时间表.md'}`);
    }
    const keys=Object.keys(resolved.cues).filter(key=>!used || used.has(key));
    const wordFrames={}, points=[];
    for(const key of keys) {
      const loc=wordFrame({in:resolved.cues[key][0]},shot,{fps:job.fps});
      if(job.everyNthFrame>1 && loc.valid) loc.frame=loc.outputFrame*job.everyNthFrame;
      wordFrames[key]=loc.frame;
      if(!used && (Object.hasOwn(resolved.timeline.cues,key) || Object.hasOwn(resolved.music.cues,key))) continue;
      if(MUSIC_CUE.test(key)) continue;
      points.push({key,...resolved.evidence[key],...loc,range:resolved.cues[key],shot:shot.id});
    }
    return {...shot,wordFrames,wordPoints:points,renderStart:shot.startFrame/job.fps};
  });
  return {...job,film,shots,wordEvidence:resolved.evidence};
}

/**
 * 词级检查帧与人声片段是中间证据，放在 .cache/ 下并按「镜头渲染哈希 + 帧位」增量复用；
 * review/ 里只登记汇总报告。shots 给定时只检查这些镜头，报告另存为「-局部」，不覆盖整片报告。
 */
export async function writeWordReview(job,{video=null,renderStills=null,shots=null,shotKey=null}={}) {
  const scoped=shots ? new Set(shots) : null;
  const points=job.shots.filter(s=>!scoped || scoped.has(s.id)).flatMap(s=>s.wordPoints || []);
  const stem=job.variant.review('词级同步.json').slice(0,-5)+(job.proxy?'-proxy':'')+(scoped?'-局部':'');
  const base=reviewFile(job.filmDir,stem,{ensure:true});
  const dir=path.join(job.variant.cacheDir,'word-review');
  const videoKey=video ? (st=>`${st.size}:${st.mtimeMs}`)(fs.statSync(video)) : '';
  let reused=0,rendered=0;
  try {
  for(const p of points) {
    p.images=[];
    const shot=job.shots.find(s=>s.id===p.shot);
    if(!p.valid) continue;
    fs.mkdirSync(dir,{recursive:true});
    const renderKey=hash(JSON.stringify([shotKey?shotKey(job,shot):null,p.key,p.frame,shot.startFrame,videoKey]));
    for(const delta of [-1,0,1]) {
      const local=p.outputFrame+delta;
      if(local<0 || local>=shot.frames) continue;
      const prefix=`${p.id}-${p.shot}-${delta+1}-`;
      const out=path.join(dir,`${prefix}${hash(renderKey+':'+local).slice(0,12)}.png`);
      if(fs.existsSync(out)) reused++;
      else {
        if(video) await run(['-i',video,'-vf',`select=eq(n\\,${shot.startFrame+local})`,'-frames:v','1',out]);
        else if(renderStills) {
          const work=path.join(dir,'.tmp');
          fs.rmSync(work,{recursive:true,force:true});fs.mkdirSync(work,{recursive:true});
          const files=await renderStills([{shot:shot.id,t:local/job.fps}],work);
          fs.copyFileSync(files[0],out);
          fs.rmSync(work,{recursive:true,force:true});
        } else continue;
        rendered++;
        for(const old of fs.readdirSync(dir)) if(old.startsWith(prefix) && old.endsWith('.png') && path.join(dir,old)!==out) fs.rmSync(path.join(dir,old),{force:true});
      }
      p.images.push(out);
    }
    if(p.source) {
      const inPoint=p.range[0]-(job.film.audio.voices.find((v,i)=>voiceName(v,i)===p.voice)?.at || 0);
      const start=Math.max(0,inPoint-0.2), end=Math.min(p.source.duration,inPoint+0.6);
      p.audio=path.join(dir,`${p.id}-${hash(`${p.source.audio_sha256}:${start}:${end}`).slice(0,12)}.wav`);
      if(!fs.existsSync(p.audio)) await run(['-ss',String(start),'-i',path.resolve(job.filmDir,p.source.file),'-t',String(end-start),p.audio]);
    }
  }
  } catch(e) {
    atomic(base+'.json',{version:1,status:'证据生成失败/未验证',errors:[e.message],points:[]});
    fs.writeFileSync(base+'.md','# 词级同步\n\n证据生成失败/未验证：'+e.message+'\n');
    throw e;
  }
  if(points.length) job.log(`  词级检查帧：新渲 ${rendered} 张，复用 ${reused} 张`);
  const report={version:1,generatedAt:new Date().toISOString(),inputSignature:hash(JSON.stringify(points.map(p=>[p.key,p.input_sha256,p.range,p.frame,p.shot]))),aspect:job.variant.aspect,fps:job.fps,scope:scoped?[...scoped]:'all',status:!points.length?'未声明词级检查':points.every(p=>p.valid && p.verified)?'来源有效/定位可验证；画面响应待人工核对':'存在未验证词点；画面响应待人工核对',points};
  atomic(base+'.json',report);
  fs.writeFileSync(base+'.md',[`# 词级同步 · ${job.variant.aspect}`, '',report.status,'',
    ...points.flatMap(p=>[`- ${p.shot} ${p.text}：${p.method}；${p.reason}；全片 ${p.range[0].toFixed(3)}s；目标帧 ${p.globalFrame ?? '范围外'}。${p.valid?'':p.reason}`, ...p.images.map(f=>`  - [查看帧](<${f}>)`),...(p.audio?[`  - [听人声](<${p.audio}>)`]:[])]),'','源代码引用不是正确视觉响应的证明；请在既有审片节点核对。',''].join('\n'));
  job.log(`  词级同步：${base}.md（${report.status}）`);
  return report;
}
