const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');

// [Distance and offset along the scenic approach, camera height, target
// distance and offset, target height, vertical FOV, horizontal framing].
// A target can use absolute x/z coordinates for a lake or distant shoreline.
const cameras=[
 [[1,-8,6],[88,58,17],37,-.13],             // Lighthouse and the cape road
 [[50,9,9],{x:-2360,z:-2395,y:4.5},43,.04], // Long Beach
 [[10,0,5],[71,-31,12],36,.11],             // Windmill field
 [[109,-13,23],[158,28,23],43,-.10],       // Upland windmills and balloons
 [[6,-9,10],[88,46,11],41,-.12],           // Observatory
 [[26,-4,9],[88,-53,11],44,.1],            // Icy lake and observatory island
 [[-12,-4,3.4],[61,-7,8.5],47,-.04],       // Tea rows and the estate
 [[37,2,9],[84,44,15],41,-.08],           // Pagoda above the terraced slopes
 [[3,0,3.8],[58,7,6.5],39,.025],         // Lantern bridge and its gateway
 [[159,42,12],[84,42,18.5],50,.10],      // Pagoda reflected in the lake
 [[-2,5,9],[99,52,22],40,-.1],           // Harbor wheel
 [[15,0,7],[72,0,12],40,-.12],           // Neon waterfront
 [[-11,0,5.2],[60,1,14],44,.02],          // Sandstone gate
 [[77,3,7],[158,-12,8],45,-.09],         // Beyond the arch, into the canyon
 [[14,0,4],[71,-10,8],42,.04],           // Covered bridge and maple canopy
 [[45,3,5],[84,-17,13],42,.08],          // Lanterns with the maple pagoda
 [[5,-1,6],[66,1,7],41,-.035],           // Blue crystal stone circle
 [[78,6,8],[137,-36,8],43,.09],          // Moonlit tidal flats
];
const width=1320,height=544;
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const previewName=id=>id+'.webp';

function viewFor(spot,id,sample,floor){
 const sign=spot.id%2?1:-1;
 const local=(d,offset)=>{
  const point=sample(spot.edge,spot.d+sign*d),yaw=point.yaw+(sign<0?Math.PI:0);
  return {x:point.x+Math.cos(yaw)*offset,z:point.z+Math.sin(yaw)*offset,yaw}
 };
 const [[d,offset,lift],target,fov,pan]=cameras[id];
 const pose=local(d,offset);
 const point=Array.isArray(target)?local(target[0],target[1]):target;
 const y=Array.isArray(target)?floor(point.x,point.z)+target[2]:target.y;
 const eye=Math.max(floor(pose.x,pose.z)+lift,.45);
 return {
  pose,
  photo:{distance:0,yaw:Math.atan2(point.x-pose.x,pose.z-point.z),height:lift,
   tilt:Math.atan2(y-eye,Math.hypot(point.x-pose.x,point.z-pose.z)),
   fov,pan,hide:true,focus:false},
 };
}

async function capture(page,dir,selected,spots,sample,floor){
 await page.waitForFunction(()=>window.qa&&!qa.g.busy);
 await page.evaluate(()=>qa.action('quality:2'));
 await page.locator('[data-do="roam"]').click();
 await page.waitForFunction(()=>qa.g.tour&&!qa.g.busy);
 await page.evaluate(()=>{qa.g.busy=true});
 fs.mkdirSync(dir,{recursive:true});
 const seen=new Set(),rows=[];
 for(const id of selected){
  const spot=spots[id];
  const {encoded,light,variation,pose,faces}=await page.evaluate(async shot=>{
   const {scene,t}=qa.g.tour;
   t.place(shot.pose);
   t.mode='photo';t.photo=shot.photo;
   const deadline=performance.now()+12000;
   do{await scene.landAt()}while(!scene.tiles.ready&&performance.now()<deadline);
   if(!scene.tiles.ready)throw new Error('Scenery tiles did not finish loading');
   qa.view.resetBudget?.();
   scene.draw(9.73,1/30);scene.draw(9.73,1/30);
   const source=document.getElementById('view'),image=document.createElement('canvas');
   image.width=1000;image.height=412;
   const ctx=image.getContext('2d',{willReadFrequently:true});
   ctx.imageSmoothingQuality='high';
   // Preserve the camera's composition if the browser changes its backing resolution.
   const fit=Math.min(source.width/image.width,source.height/image.height);
   const sw=image.width*fit,sh=image.height*fit;
   ctx.drawImage(source,(source.width-sw)/2,(source.height-sh)/2,sw,sh,0,0,image.width,image.height);
   const rgba=ctx.getImageData(0,0,image.width,image.height).data;
   let sum=0,squares=0,count=0;
   for(let i=0;i<rgba.length;i+=68){
    const luma=rgba[i]*.2126+rgba[i+1]*.7152+rgba[i+2]*.0722;
    sum+=luma;squares+=luma*luma;count++;
   }
   return {encoded:image.toDataURL('image/webp',.91),light:sum/count,
    variation:Math.sqrt(Math.max(0,squares/count-(sum/count)**2)),
    pose:[scene.cam.position.x,scene.cam.position.y,scene.cam.position.z],
    faces:qa.view.info.render.triangles};
  },viewFor(spot,id,sample,floor));
  assert(encoded.startsWith('data:image/webp;base64,'),'Browser must support WebP encoding');
  const data=Buffer.from(encoded.split(',')[1],'base64'),sha256=digest(data);
  assert(light>8&&light<245&&variation>6&&data.length>6500,`Blank or broken postcard ${id}`);
  assert(!seen.has(sha256),`Duplicate postcard ${id}`);
  seen.add(sha256);
  fs.writeFileSync(path.join(dir,previewName(id)),data);
  rows.push({id,name:spot.name,sha256,bytes:data.length,light,variation,pose,faces});
  console.log(String(id+1).padStart(2,'0'),spot.name,data.length+' B');
 }
 fs.writeFileSync(path.join(dir,'capture.json'),JSON.stringify(rows,null,2)+'\n');
 if(rows.length===spots.length)await contactSheet(page,dir,rows);
}

async function contactSheet(page,dir,rows){
 const photos=rows.map(({id,name})=>({
  label:`${String(id+1).padStart(2,'0')}  ${name}`,
  data:'data:image/webp;base64,'+fs.readFileSync(path.join(dir,previewName(id))).toString('base64')
 }));
 const jpg=await page.evaluate(async photos=>{
  const columns=3,thumbWidth=400,thumbHeight=165,gap=12,labelHeight=31;
  const mosaic=document.createElement('canvas');
  mosaic.width=columns*thumbWidth+(columns+1)*gap;
  mosaic.height=Math.ceil(photos.length/columns)*(thumbHeight+labelHeight+gap)+gap;
  const ctx=mosaic.getContext('2d');
  ctx.fillStyle='#091925';ctx.fillRect(0,0,mosaic.width,mosaic.height);
  ctx.imageSmoothingQuality='high';
  ctx.font='600 17px "Microsoft YaHei", sans-serif';
  ctx.fillStyle='#d8eae9';
  for(let i=0;i<photos.length;i++){
   const image=new Image();image.src=photos[i].data;await image.decode();
   const x=gap+(i%columns)*(thumbWidth+gap);
   const y=gap+Math.floor(i/columns)*(thumbHeight+labelHeight+gap);
   ctx.drawImage(image,x,y,thumbWidth,thumbHeight);
   ctx.fillText(photos[i].label,x+2,y+thumbHeight+22);
  }
  return mosaic.toDataURL('image/jpeg',.93).split(',')[1];
 },photos);
 fs.writeFileSync(path.join(dir,'contact.jpg'),Buffer.from(jpg,'base64'));
}

async function verify(page,dir,spots,screenshots='output/v174'){
 fs.mkdirSync(screenshots,{recursive:true});
 await page.locator('[data-do="roam"]').click();
 await page.locator('[data-do="tour:map"]:visible').first().click();
 assert.equal(await page.locator('.w-pin').count(),spots.length);
 const hashes=new Set();
 for(const s of spots){
  await page.locator(`[data-do="tour:pick:${s.id}"]`).click();
  const image=await page.locator('.w-postcard img').evaluate(async img=>{
   await img.decode();
   return {name:img.alt,src:img.getAttribute('src'),width:img.naturalWidth,height:img.naturalHeight};
  });
  assert.equal(image.name,s.name);
  assert(image.src?.startsWith('data:image/webp;base64,'));
  const sha=digest(Buffer.from(image.src.split(',')[1],'base64'));
  assert.equal(sha,digest(fs.readFileSync(path.join(dir,previewName(s.id)))),`Outdated preview for ${s.name}`);
  assert.deepEqual([image.width,image.height],[1000,412]);
  assert(!hashes.has(sha),`Duplicate preview for ${s.name}`);
  if(s.id===8||s.id===6||s.id===7){
   await page.screenshot({path:path.join(screenshots,'map-'+s.id+'.jpg'),quality:96});
  }
  hashes.add(sha);
 }
 console.log(`Verified ${hashes.size} distinct map previews with networking disabled`);
}

async function main(){
 const [mode='capture',build=mode==='capture'?'output/v174/qa.html':'index.html',
  dir=mode==='capture'?'output/v174/cards':'art/travel',option]=process.argv.slice(2);
 assert(['capture','verify'].includes(mode),'Usage: node tools/postcards.cjs capture|verify [build] [directory] [capture IDs or verification output]');
 const {spots,sample}=await import('../src/roam/atlas.js');
 const {floor}=await import('../src/roam/trip.js');
 const ids=mode==='capture'?option:undefined;
 const selected=ids===undefined?spots.map(s=>s.id):[...new Set(ids.split(',').map(s=>s.trim()===''?NaN:Number(s)))];
 assert(selected.every(id=>Number.isInteger(id)&&id>=0&&id<spots.length),'Invalid spot id');
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const viewport=mode==='capture'?{width,height}:{width:1440,height:810};
  const page=await browser.newPage({offline:true,viewport});
  page.setDefaultTimeout(45000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error'||/INVALID_|feedback loop/i.test(m.text()))errors.push(m.text())});
  page.on('request',r=>{if(/^https?:/i.test(r.url()))errors.push(r.url())});
  await page.goto(pathToFileURL(path.resolve(build)).href);
  if(mode==='capture')await capture(page,dir,selected,spots,sample,floor);
  else await verify(page,dir,spots,option);
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}

main().catch(e=>{console.error(e);process.exitCode=1});
