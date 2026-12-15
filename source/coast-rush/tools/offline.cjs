// Release smoke test. Make the installed Playwright package available via NODE_PATH.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const dest=path.resolve(process.argv[2]||'output/playwright/v16/release');fs.mkdirSync(dest,{recursive:true});
const url=pathToFileURL(path.resolve('index.html')).href;
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const errors=[],http=[];
  const ctx=await browser.newContext({offline:true,viewport:{width:1536,height:864}});
  const page=await ctx.newPage();page.setDefaultTimeout(15500);
  page.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});page.on('request',r=>{if(/^https?:/.test(r.url()))http.push(r.url())});
  const shots=async name=>{await page.waitForTimeout(450);await page.screenshot({path:path.join(dest,name+'.jpg'),quality:94})};
  const button=text=>page.getByRole('button',{name:text,exact:true});const go=async cmd=>{await page.locator(`[data-do="${cmd}"]:visible`).first().click();if(/^(garage|car:|scene:|backdrop|back|deploy)/.test(cmd))await page.waitForTimeout(680)};
  const home=async()=>{await page.goto(url);await button('开始比赛').waitFor();await page.waitForTimeout(1150);assert.equal(await page.evaluate(()=>typeof window.qa),'undefined')};
  async function pixels(){return page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>{const v=document.querySelector('#view'),c=document.createElement('canvas');c.width=96;c.height=54;let a=c.getContext('2d');a.drawImage(v,0,0,96,54);let p=a.getImageData(0,0,96,54).data;let sum=0,hash=0;for(let i=0;i<p.length;i+=4){sum+=p[i]+p[i+1]+p[i+2];hash=(Math.imul(hash,31)+p[i])>>>0}resolve({brightness:Math.round(sum/15552),hash})}))) }
  const check=async name=>{let a=await pixels();await page.waitForTimeout(480);let b=await pixels();console.log(name,a,b);assert(a.brightness>15&&b.brightness>15);assert.notEqual(a.hash,b.hash)};
  await home();await go('settings');await go('quality:2');await go('back');await check('desktop');await shots('title');await go('garage');await go('photo');await shots('framing');
  await page.mouse.move(801,409);await page.mouse.down();await page.mouse.move(845,391,{steps:8});await page.mouse.up();await go('zoom:-1');
  let still=page.waitForEvent('download');await go('still');await (await still).saveAs(path.join(dest,'prism.png'));await go('back');await go('car:1');await go('paint:3');await go('stripe:2');await shots('garage');await go('deploy');await home();
  await go('garage');assert.equal(await page.locator('.paint .picked').getAttribute('data-do'),'paint:3');await go('backdrop:1');await shots('lighting');await go('back');await go('choose');await go('match');await go('back');await go('scene:2');await page.waitForTimeout(710);
  await page.setViewportSize({width:390,height:844});await check('mobile');await shots('portrait');await go('scene:0');await check('coast mobile');await shots('coast-mobile');await go('scene:2');await go('choose');await shots('courses-mobile');assert.equal(await page.locator('.course.selected h2').textContent(),'星港飞驰');await go('mode:0');await go('book:1');assert((await page.locator('.course.selected').innerText()).includes('3.95'));await go('book:0');assert((await page.locator('.course.selected').innerText()).includes('8.40'));await go('back');
  await page.setViewportSize({width:1536,height:864});await go('choose');await go('mode:1');await go('track:2');await shots('courses');await go('begin');await page.locator('#ride').waitFor();await page.waitForTimeout(4910);await page.keyboard.down('Shift');await shots('port');await page.keyboard.up('Shift');await check('moving');
  await page.keyboard.press('Escape');await button('继续比赛').waitFor();let stamp=await page.locator('#time').textContent();await page.waitForTimeout(300);assert.equal(stamp,await page.locator('#time').textContent());await go('quit');await go('mode:3');await go('track:0');await go('begin');await page.locator('.twin').waitFor();await page.waitForTimeout(5120);await page.keyboard.down('Period');await shots('duel');await page.keyboard.up('Period');await page.keyboard.press('Escape');await go('quit');
  await go('mode:0');await go('level:0');await go('begin');await page.locator('#ride').waitFor();await page.waitForTimeout(5470);await shots('coast');await page.waitForTimeout(7200);await shots('bridge');await page.keyboard.press('c');await page.keyboard.press('c');await shots('hood');await page.keyboard.press('c');
  await button('下一站').waitFor({timeout:272000});await shots('result');await go('watch');await page.locator('#seek').waitFor();await shots('film');await page.keyboard.press('Space');
  for(let i=0;i<7;i++){
   await page.keyboard.press('ArrowRight');await shots('camera-'+i);
   let sample=await pixels();console.log('camera',i,sample);assert(sample.brightness>15);
   await page.keyboard.press('c');
  }
  const download=page.waitForEvent('download');await go('shot');await (await download).saveAs(path.join(dest,'photo.png'));await home();await go('choose');await button('继续征程').waitFor();await shots('resume');assert.equal(await page.locator('.course.selected h2').textContent(),'绯叶山道');
  console.log('Offline run complete.',{errors,http});assert.deepEqual(errors,[]);assert.deepEqual(http,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

