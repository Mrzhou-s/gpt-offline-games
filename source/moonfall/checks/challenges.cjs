'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const O=require('../orbit/sim.js'),B=require('../orbit/record.js'),T=require('../orbit/trials.js');
const results=[];
for(let i=0;i<T.definitions.length;i++){
 const w=O.buildTerrain(i),trial=T.generate(w),live=B.split(trial.start,trial.n),auto=B.split(trial.start,trial.n);
 assert.equal(trial.n,[2505,4789,2550][i]);assert(!live.frames.at(-1).end);
 while(!live.frames.at(-1).end)B.append(live,w,O.AID<<7);
 while(!auto.frames.at(-1).end)B.append(auto,w,O.AUTO<<7);
 assert.equal(T.judge(trial,auto),null);const idle=T.judge(trial,live);assert(!idle.success&&!idle.touched&&idle.err>trial.d.target);
 const demo=B.unpack(w,B.pack(trial.demo));assert.deepEqual(demo.frames,trial.demo.frames);
 assert.deepEqual(demo.frames.slice(0,trial.n+1),trial.start.frames);
 const grade=T.judge(trial,demo);assert(grade.success&&grade.err<trial.d.target&&grade.fuel>0);
 const changed=B.split(demo,demo.commands.length);changed.commands[0]=1;assert.equal(T.judge(trial,changed),null);
 const autoStep=B.split(demo,demo.commands.length);autoStep.commands[trial.n+1]=0;assert.equal(T.judge(trial,autoStep),null);
 const name='trial-'+String(i+1)+'.json';fs.writeFileSync(path.join(__dirname,name),JSON.stringify(B.pack(demo),null,2)+'\n');
 results.push({name:trial.d.name,handoverTick:trial.n,limit:trial.d.target,zeroInput:idle,reference:grade,trace:name});
 console.log(trial.d.name,'no input',idle.err.toFixed(3),'reference',grade.err.toFixed(3),'limit',trial.d.target);
}
fs.writeFileSync(path.join(__dirname,'trials-summary.json'),JSON.stringify(results,null,2)+'\n');
