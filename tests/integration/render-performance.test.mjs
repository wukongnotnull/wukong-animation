import { initializeProduction } from '../../plugin/engine/core/state.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { check } from '../../plugin/engine/pipelines/browser/index.mjs';

const ready=(await check()).ok;
const wka=(...args)=>spawnSync(process.execPath,[path.resolve('plugin/engine/bin/wka.mjs'),...args],{encoding:'utf8',env:{...process.env,WKA_NO_FONT_DOWNLOAD:'1',WKA_WORKERS:'1'}});
const shot=color=>`wk.shot({render(ctx,t,s){ctx.fillStyle='${color}';ctx.fillRect(0,0,s.W,s.H);}});`;

test('日常预览只更新选定或变化的镜头，复用原片段，不拼接整片；清理保护声音和定稿', {skip:!ready,timeout:120000}, () => {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'wka-local-preview-'));initializeProduction(dir);
  const run=(...args)=>{const r=wka(...args);assert.equal(r.status,0,r.stderr);return r;};
  try {
    fs.mkdirSync(path.join(dir,'shots'));
    fs.writeFileSync(path.join(dir,'shots/s01.js'),shot('red'));
    fs.writeFileSync(path.join(dir,'shots/s02.js'),shot('blue'));
    fs.writeFileSync(path.join(dir,'film.json'),JSON.stringify({title:'preview',style:'ink-wash',size:[320,180],fps:30,seed:1,audio:{voice_source:'none'},shots:[{id:'s01',file:'shots/s01.js',duration:0.4},{id:'s02',file:'shots/s02.js',duration:0.4}]}));
    run('preview',dir,'--only','s01');
    const manifest=()=>JSON.parse(fs.readFileSync(path.join(dir,'.cache/16x9/manifest.json'))).shots;
    assert.deepEqual(Object.keys(manifest()),['s01-proxy-wc']);
    assert.equal(fs.existsSync(path.join(dir,'.cache/16x9/video-proxy.mp4')),false);
    assert.equal(fs.existsSync(path.join(dir,'.cache/16x9/timing-proxy.json')),false);
    assert.notEqual(wka('signoff',dir,'仅看过局部','--step','8').status,0,'局部预览不能代替完整小样验收');
    assert.ok(fs.existsSync(path.join(dir,'review/小样/局部小样-16x9/s01.mp4')));
    const first=manifest()['s01-proxy-wc'];
    run('preview',dir);
    assert.equal(manifest()['s01-proxy-wc'].at,first.at);
    const second=manifest()['s02-proxy-wc'];
    const reuse=run('preview',dir);
    assert.doesNotMatch(reuse.stdout,/渲染 \d+ 个镜头用时/);
    fs.writeFileSync(path.join(dir,'shots/s01.js'),shot('green'));
    run('preview',dir);
    assert.notEqual(manifest()['s01-proxy-wc'].hash,first.hash);
    assert.equal(manifest()['s02-proxy-wc'].at,second.at);
    assert.equal(fs.existsSync(first.file),false,'只保留最新小样');
    assert.notEqual(wka('preview',dir,'--only','missing').status,0);
    run('preview',dir,'--native','--only','s01');
    assert.ok(manifest().s01);assert.ok(manifest()['s01-proxy-wc']);
    const mix=path.join(dir,'source.wav');
    const sound=spawnSync('ffmpeg',['-v','error','-y','-f','lavfi','-i','sine=f=440:d=0.4','-af','apad=pad_dur=0.4',mix]);
    assert.equal(sound.status,0,String(sound.stderr));
    const filmFile=path.join(dir,'film.json');const film=JSON.parse(fs.readFileSync(filmFile));film.audio={voice_source:'none',tracks:[{file:'source.wav'}]};fs.writeFileSync(filmFile,JSON.stringify(film));
    run('preview',dir,'--only','s02');
    const pcm=spawnSync('ffmpeg',['-v','error','-i',path.join(dir,'review/小样/局部小样-16x9/s02.mp4'),'-map','0:a:0','-f','s16le','-ac','1','-ar','8000','-']);
    assert.equal(pcm.status,0,String(pcm.stderr));
    assert.ok(pcm.stdout.length>4000,'局部小样包含对应时段声轨');
    let peak=0;for(let i=0;i<pcm.stdout.length;i+=2) peak=Math.max(peak,Math.abs(pcm.stdout.readInt16LE(i)));
    assert.ok(peak<50,'s02对应静音段，不能错用s01的声音');
    const retained={'.cache/mix.wav':'keep','.wka/approved/s01.mp4':'keep','.wka/state.json':JSON.stringify({flow:10,step:9,history:[],approved:{mainId:'keep'}}),'out.mp4':'keep','audio/voice.wav':'keep'};
    for(const [f,bytes] of Object.entries(retained)) {
      fs.mkdirSync(path.dirname(path.join(dir,f)),{recursive:true});fs.writeFileSync(path.join(dir,f),bytes);
    }
    run('clean',dir,'--render-cache');
    assert.equal(fs.existsSync(path.join(dir,'.cache/16x9/segments')),false);
    for(const [f,bytes] of Object.entries(retained)) assert.equal(fs.readFileSync(path.join(dir,f),'utf8'),bytes);
    assert.notEqual(wka('clean',dir).status,0,'清理必须明确类型');
  } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
