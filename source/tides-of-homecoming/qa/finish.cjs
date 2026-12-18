// Black-box, offline, disposable browser contexts. No hooks in the game.
const { chromium } = require('playwright');
const fs = require('node:fs');
const { resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const out = 'output/playwright/tides/finish/';
const file = process.argv.includes('--preview') ? 'output/playwright/tides/voyage.html' : 'index.html';
const classic = '落日钓场.html';
const sha = path => createHash('sha256').update(fs.readFileSync(path)).digest('hex');
const key = 'sunset-pier.homecoming.v1';
const report = {hash:sha(file), old:null, scenes:{}, fallback:[], sight:{}, errors:[]};
const url = path => pathToFileURL(resolve(path)).href;
fs.mkdirSync(out,{recursive:true});
const records = Array.from({length:24},(_,i)=>({n:i%4,best:i%4?8:0}));
const guard = page => {
  page.setDefaultTimeout(7400);
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('request',r=>{if(/^https?:/i.test(r.url()))report.errors.push('Remote request: '+r.resourceType());});
};
const wait = async page=>{
  await page.locator('#boot').waitFor({state:'hidden',timeout:20000});
  await page.evaluate(async()=>{await document.fonts.ready});
  await page.waitForTimeout(490);
};
const action = (page,a)=>page.locator('dialog[open] [data-act="'+a+'"]:visible').first().click();
const save = page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
const submit = (page,buffer)=>page.setInputFiles('#importSave',{name:'潮汐.json',mimeType:'application/json',buffer});
const exported = async page=>{
  const event=page.waitForEvent('download');
  await action(page,'export');
  return fs.readFileSync(await (await event).path());
};

async function legacy(browser){
  if(!fs.existsSync(classic)){
    console.log('Skipped actual v2 UI: add the earlier 落日钓场.html beside the new file to exercise the old exporter.');
    return;
  }
  const context=await browser.newContext({offline:true,viewport:{width:1366,height:768}});
  // Do not use a player's existing browser data, even when both files share storage.
  const before=await context.newPage();guard(before);
  await before.addInitScript(obj=>localStorage.setItem('sunset-pier.tides.v2',JSON.stringify(obj)),{
    records,coins:732,day:3,gear:[1,2,3,1],relics:[1,2,1],town:[1,2,3],casts:76,sound:false
  });
  await before.goto(url(classic));await wait(before);
  await before.locator('#settings').click();
  const raw=await exported(before), data=JSON.parse(raw);
  assert.equal(data.version,2);assert.equal(data.progress.coins,732);
  assert.equal(data.progress.total,36);
  await context.close();
  const after=await browser.newContext({offline:true,viewport:{width:1366,height:768}});
  const page=await after.newPage();guard(page);
  await page.goto(url(file));await wait(page);
  const settings=async()=>{
    await page.keyboard.press('Tab');
    await page.locator('dialog[open] [data-show="settings"]').click();
  };
  await settings();
  const prior=JSON.parse(await exported(page)).progress;
  assert.equal(prior.total,0);
  await submit(page,Buffer.from('{"records":[]}'));
  await page.waitForTimeout(380);
  assert.equal(await page.locator('[data-act="applySave"]:visible').count(),0);
  await submit(page,raw);
  await page.locator('[data-act="applySave"]:visible').waitFor();
  await page.screenshot({path:out+'confirm.png'});
  await action(page,'back');
  assert.equal(JSON.parse(await exported(page)).progress.coins,prior.coins);
  await submit(page,raw);await action(page,'applySave');await page.waitForTimeout(380);
  await page.reload();await wait(page);await settings();
  const next=JSON.parse(await exported(page));
  assert.equal(next.version,3);
  for(const prop of ['total','coins','gear','casts','sound','records','town','relics'])
    assert.deepEqual(next.progress[prop],data.progress[prop],prop);
  const sea=next.progress.sea;
  assert.equal(sea.hull,100);assert.equal(sea.hold.length,0);
  assert.equal(sea.exhibits.filter(Boolean).length,18);
  report.old={hash:sha(classic),version:[2,3],malformedRejected:true,cancelSafe:true,
    total:next.progress.total,species:sea.exhibits.filter(Boolean).length,coins:next.progress.coins};
  console.log('OK old game export -> reject invalid -> cancel -> import -> reload -> new export',report.old);
  await after.close();
}

// CSS.getPlatformFontsForNode reports faces that painted the text, not merely CSS declarations.
async function actualFonts(page,session,name){
  await page.waitForTimeout(485);
  const items=await page.evaluate(async()=>{
    await document.fonts.ready;
    const popup=document.querySelector('dialog[open]');
    return [...document.querySelectorAll('body *')].flatMap((el,i)=>{
      if((popup&&!popup.contains(el))||!el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return [];
      if(el.closest('script,svg,style,canvas'))return [];
      const label=[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE).map(n=>n.textContent).join('').trim();
      if(!label||el.offsetWidth===0)return [];
      return [{i,label:label.slice(0,32)}];
    });
  });
  const doc=await session.send('DOM.getDocument',{depth:1});
  const {nodeIds}=await session.send('DOM.querySelectorAll',{nodeId:doc.root.nodeId,selector:'body *'});
  const outFaces={};let lines=0;
  for(const {i,label} of items){
    const {fonts}=await session.send('CSS.getPlatformFontsForNode',{nodeId:nodeIds[i]});
    if(fonts.length)lines++;
    for(const face of fonts){
      if(!face.isCustomFont)report.fallback.push({name,label,...face});
      const id=face.familyName;
      outFaces[id]=(outFaces[id]||0)+face.glyphCount;
    }
  }
  assert(lines>0,'no painted labels: '+name);
  report.scenes[name]={lines,glyphs:outFaces};
  console.log(name,lines,outFaces);
}

async function sight(page){
  await page.mouse.move(411,514);
  const base=await save(page);
  const colors={warning:[255,134,107],lure:[255,204,84],neutral:[238,252,255]};
  // Read the exact frame under the pointer before a moving fish can change the cue.
  for(const y of [493,431,380,497,496,423,491,589,543,492,422]){
    for(let x=208;x<=1152;x+=24){
      await page.mouse.move(x,y);
      const hit=await page.evaluate(async({x,y,colors,found})=>{
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        const c=document.getElementById('world'),cx=c.width/innerWidth,cy=c.height/innerHeight;
        const rgb=[...c.getContext('2d').getImageData(Math.floor(x*cx),Math.floor(y*cy),1,1).data].slice(0,3);
        const kind=Object.keys(colors).find(k=>!found.includes(k)&&colors[k].every((n,i)=>Math.abs(rgb[i]-n)<5));
        if(!kind)return null;
        return {x,y,rgb,kind,screen:c.toDataURL('image/png').split(',')[1]};
      },{x,y,colors,found:Object.keys(report.sight)});
      if(hit){
        const {kind,screen,...event}=hit;
        report.sight[kind]=event;
        fs.writeFileSync(out+kind+'.png',Buffer.from(screen,'base64'));
        console.log(kind,event);
      }
      if(Object.keys(report.sight).length===3)break;
    }
    if(Object.keys(report.sight).length===3)break;
  }
  const edges=[];
  for(const [x,y] of [[555,618],[48,474],[670,386]]){
    await page.mouse.move(x,y);await page.waitForTimeout(100);
    // A foreground vignette darkens the last water row. Check circle geometry,
    // not just one pixel (which can belong to the old, displaced crosshair).
    const circle=await page.evaluate(([x,y])=>{
      const c=document.querySelector('#world'),sx=c.width/innerWidth,sy=c.height/innerHeight;
      const r=18*Math.min(c.width,c.height)/810,m=Math.ceil(r+4),w=2*m+1;
      const image=c.getContext('2d').getImageData(Math.floor(x*sx)-m,Math.floor(y*sy)-m,w,w).data;
      function sample(a,b){
        const i=(Math.floor(m+y*sy%1+b)*w+Math.floor(m+x*sx%1+a))*4;return image[i];
      }
      let points=0;
      for(let i=0;i<32;i++){
        const angle=(i+.5)*Math.PI/16;
        const reds=[-.55,0,.55].map(d=>sample((r+d)*Math.cos(angle),(r+d)*Math.sin(angle)));
        if(Math.max(...reds)>135)points++;
      }
      const center=sample(0,0);
      return {center,points,matched:center>148&&points>=27};
    },[x,y]);
    edges.push({x,y,...circle});
  }
  await page.mouse.click(644,170);await page.waitForTimeout(250);
  assert.match(await page.locator('#rodAction').innerText(),/瞄准水面/);
  await page.waitForFunction(()=>document.getElementById('rodDetail').textContent.includes('金圈'));
  report.edges=edges;
  console.log('edge aim',edges);
  const end=await save(page);
  assert.equal(Object.keys(report.sight).length,3);
  assert.equal(end.casts,base.casts);
  assert.deepEqual(end.stock,base.stock);
  assert.equal(end.sea.chum,base.sea.chum);
  console.log('OK mouse, three colors, sky tap ignored, hint returns, no lost supplies');
  await page.mouse.click(555,618);await page.waitForTimeout(220);
  assert.equal((await save(page)).casts,base.casts+1);
  console.log('OK near edge click spent precisely one cast');
}

async function typeAndAim(browser,width,height){
  const ctx=await browser.newContext({offline:true,viewport:{width,height},isMobile:width===390,hasTouch:width===390,deviceScaleFactor:1});
  const page=await ctx.newPage();guard(page);
  const session=await ctx.newCDPSession(page);
  await session.send('DOM.enable');await session.send('CSS.enable');
  const check=label=>actualFonts(page,session,width+'-'+label);
  const tap=sel=>page.locator(sel+':visible').first()[width===390?'tap':'click']();
  const open=k=>tap('dialog[open] [data-show="'+k+'"]');
  const close=()=>tap('#dismiss');
  await page.goto(url(file));await wait(page);
  await check('sea');
  await tap('#helmSwitch');await check('studio');await close();
  await tap('[data-show=seaMenu]');await open('settings');await check('preferences');await close();
  await tap('[data-act=fishHere]');await check('angler');
  if(width===1366)await sight(page);
  for(const [i,x,z] of [[0,-15,-28],[1,172,215]]){
    // Install the synthetic port only after the outgoing pagehide autosave.
    await page.addInitScript(([k,s,id])=>{
      if(sessionStorage.getItem(id))return;
      localStorage.setItem(k,JSON.stringify(s));sessionStorage.setItem(id,'1');
    },[key,{records,coins:2570,sea:{x,z,open:7,clock:481,visits:7,sailHealth:i?98.7:99.7}},'port'+i]);
    await page.reload();await wait(page);
    await tap('#docking');
    await check('port'+i);
    if(width===1366){
      await open('seaStore');
      const repair=page.locator('dialog [data-act=repair]');
      const disabled=await repair.isDisabled();
      const text=(await repair.innerText()).trim();
      console.log('sail',i?'98.7':'99.7',text,'disabled',disabled);
      (report.bills??=[]).push({wear:i?1.3:.3,text,disabled});
      if(i){
        const coins=(await save(page)).coins;
        await repair.click();await page.waitForTimeout(225);
        const later=await save(page);
        assert.equal(later.coins,coins-1);
        assert.equal(later.sea.sailHealth,100);
        assert(await repair.isDisabled());
      }
      await close();await tap('#docking');
    }
    if(!i){
      await open('market');await check('market');await close();
      await tap('#docking');
    }
    await action(page,'quay');await check('pier'+i);
    await tap('#action');await check('float'+i);
    await page.screenshot({path:out+width+'-pier'+i+'.png'});
  }
  await ctx.close();
}

(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  report.engine=browser.version();
  if(!process.argv.includes('--skip-old'))await legacy(browser);
  for(const size of [[1366,768],[1536,864],[390,844]])await typeAndAim(browser,...size);
  assert.deepEqual(report.errors,[]);
  assert.deepEqual(report.bills.map(x=>x.disabled),[true,false]);
  assert(report.edges.every(x=>x.matched),'edge of aim field should not jump on click');
  assert.deepEqual(report.fallback,[]);
  assert.equal(sha(file),report.hash);
  console.log('OK custom fonts, offline, no JS errors, unchanged HTML');
 }finally{
  fs.writeFileSync(out+'audit.json',JSON.stringify(report,null,2));
  await browser.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});
