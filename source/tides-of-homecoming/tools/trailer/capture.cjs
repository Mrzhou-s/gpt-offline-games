// Fixed-step capture. Source and index.html are opened read-only. Work files
// contain the instrumentation, never either of the two playable releases.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {createHash}=require('node:crypto');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
const work=path.resolve(process.env.TRAILER_WORK||path.join(root,'output/cinema'));
const lens=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const master=fs.readFileSync(path.join(root,'index.html'),'utf8');
const hash=createHash('sha256').update(master).digest('hex');
const fps=60;
const shots={
  lamp:4,calf:4,scarf:2,canvas:3,harbor:4,skim:2,shoal:2,wheel:1.5,
  unseal:2,pass:3.5,terraces:3,twinDay:4,twinNight:4,palace:3,relic:2,
  lanterns:3,dragon:4,monsoon:2,sprint:2,beacon:1.5,hush:4,rise:3,
  escort:4,chorus:7,north:8,pod:4,distant:6
};
const proof=process.argv.includes('--proof');
const unit=process.argv.includes('--play')?'play':'ocean';
const out=path.join(work,proof?'proof':'takes');
const options=process.argv.slice(2).filter(x=>!x.startsWith('--'));
const width=proof?1280:2560,height=proof?540:1080;
const ffmpeg=process.env.FFMPEG||'ffmpeg';
fs.mkdirSync(out,{recursive:true});

function director() {
  let doc=master;
  function change(before,after) {
    assert(doc.includes(before),'Engine changed at '+before.slice(0,65));
    doc=doc.replace(before,()=>after);
  }
  change('const surfaceProgram=program(horizonVertex,horizonFragment);',
         'const filmShader='+JSON.stringify(lens('lens.frag'))+';\n'+
         'const surfaceProgram=program(horizonVertex,horizonFragment);\n'+lens('lens.js'));
  // A printed shade for the one opening macro. It uses the actual lit buoy,
  // so the illustration moves with the paper and is present in the reflection.
  change('place(a.lantern,0,x,', 'place(a.lantern,v.shot?.paper?16:0,x,');
  change('out vec3 normalDir;', 'out vec3 normalDir;\nout vec3 paperLocal;');
  change('world=move(v)*scale+center;', 'paperLocal=pos;\n  world=move(v)*scale+center;');
  change('float sunlight(vec3 p) {', lens('paper.frag')+'\nfloat sunlight(vec3 p) {');
  change('if(passId==1)col*=mix(', 'if(model==16)col=litPaper(col);\n  if(passId==1)col*=mix(');
  change('const sunset=painting(', 'const cutout=painting(pictures.whale);\n  const sunset=painting(');
  change('sampler(u.shadowDepth,5,', 'sampler(u.cutout,8,cutout);\n      sampler(u.shadowDepth,5,');
  change('const shadowSize=1536;', 'const shadowSize=3072;');
  change('min(.73,sqrt(900000/(w*h)))','1');
  change("sea.getContext('webgl2',{alpha:false,antialias:true",
         "sea.getContext('webgl2',{alpha:true,premultipliedAlpha:false,antialias:true");
  change('if(model==0 && passId==0){','if(false){');
  change('color=vec4(col,1.);', 'color=vec4(col,1.-6./(6.+max(.01,dot(world-eye,ahead))));');
  change('color=vec4(sea,1.);', 'color=vec4(sea,1.-6./(6.+dist*dot(v,ahead)));');
  change('scene(null,g.drawingBufferWidth,g.drawingBufferHeight,0);',
         'scene(null,g.drawingBufferWidth,g.drawingBufferHeight,0);\n    filmPass(camera,light,view);');
  change('const camera=bayCamera(view,W,H);','const camera=view.filmCamera||bayCamera(view,W,H);');
  change('const renderer=makeBayRenderer(waters);',
         'const renderer=makeBayRenderer(waters);\n  window.seaUnit={view,renderer};');
  change('lastPaint=lastFrame;\n    requestAnimationFrame(frame);',
         'lastPaint=lastFrame;\n    window.unitReady=true;');
  change('\nbegin();\n', '\n'+lens('ocean.js')+
         '\nwindow.takeSea=takeSea;\n'+(unit==='play'?'const titleShader='+JSON.stringify(lens('title.frag'))+';\n'+
         lens('titles.js')+'\n'+lens('play.js'):'')+
         "\np.quality='fine';p.sound=false;begin();\n");
  const temp=path.join(work,'director-'+unit+'.html');
  fs.writeFileSync(temp,doc);
  return pathToFileURL(temp).href;
}

async function camera(page,name,seconds) {
  const frames=Math.round(seconds*fps);
  const spec={name,width,height,frames,fps,unit,proof};
  const time=Date.now();
  if(unit==='play')await page.evaluate(cfg=>window.prepareStage(cfg),spec);
  const meta=await page.evaluate(async spec=>{
    const {name,width,height,frames,fps,unit,proof}=spec;
    const render=unit==='ocean'?window.takeSea:window.takeStage;
    let count=0,failure;
    const chunks=[],images=[];
    const codec='avc1.640034';
    const config={width,height,codec,bitrate:84000000,framerate:fps,
      hardwareAcceleration:'prefer-software',latencyMode:'realtime',avc:{format:'annexb'}};
    let encoder;
    if(!proof){
      if(!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('Missing H.264 encoder');
      encoder=new VideoEncoder({
        output(chunk){
          const bytes=new Uint8Array(chunk.byteLength);
          chunk.copyTo(bytes);chunks.push(bytes);
        },
        error(e){failure=e}
      });
      encoder.configure(config);
    }
    const stamps=new Set([0,1,2,3,4].map(i=>Math.round((frames-1)*i/4)));
    for(let i=0;i<frames;i++){
      if(proof&&unit==='ocean'&&!stamps.has(i))continue;
      const canvas=render(name,i/fps,i/(frames-1),i);
      if(canvas.width!==width||canvas.height!==height)throw Error('Canvas changed: '+canvas.width+' × '+canvas.height);
      if(proof){
        if(stamps.has(i))images.push(canvas.toDataURL('image/jpeg',.957).split(',')[1]);
        continue;
      }
      while(encoder.encodeQueueSize>4&&!failure)await new Promise(r=>setTimeout(r,4));
      if(failure)throw failure;
      const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps),alpha:'discard'});
      encoder.encode(frame,{keyFrame:i%120===0});
      frame.close();
      count++;
      if(count%32===0)await new Promise(r=>setTimeout(r,0));
    }
    if(proof)return {images};
    await encoder.flush();encoder.close();
    if(failure)throw failure;
    if(chunks.length!==frames)throw Error(name+' frame count '+chunks.length);
    window.takeBytes=new Uint8Array(await new Blob(chunks).arrayBuffer());
    return {codec,bytes:window.takeBytes.length};
  },spec);
  if(proof){
    meta.images.forEach((image,i)=>fs.writeFileSync(path.join(out,name+'-'+i+'.jpg'),Buffer.from(image,'base64')));
  }else{
    const raw=path.join(out,name+'.h264');
    const handle=fs.openSync(raw,'w');
    try{
      for(let i=0;i<meta.bytes;i+=1024*1024){
        const data=await page.evaluate(pos=>{
          const b=window.takeBytes.subarray(pos,pos+1024*1024);
          let str='';
          for(let j=0;j<b.length;j+=16384)str+=String.fromCharCode(...b.subarray(j,j+16384));
          return btoa(str);
        },i);
        fs.writeSync(handle,Buffer.from(data,'base64'));
      }
    }finally{fs.closeSync(handle)}
    await page.evaluate(()=>delete window.takeBytes);
    assert.equal(fs.statSync(raw).size,meta.bytes);
    const file=path.join(out,name+'.mp4');
    execFileSync(ffmpeg,['-v','error','-y','-r',String(fps),'-i',raw,'-c:v','copy','-movflags','+faststart',file],{windowsHide:true});
    const digest=createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify({...spec,...meta,game:hash,sha256:digest},null,2));
    fs.unlinkSync(raw);
  }
  console.log(name,frames,'frames',((Date.now()-time)/1000).toFixed(2)+'s',meta.bytes||'proof');
}

async function shoot(){
  const url=director();
  const browser=await chromium.launch({channel:'msedge',headless:true});
  const errors=[];
  try{
    const ctx=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,offline:true});
    const page=await ctx.newPage();
    page.on('pageerror',e=>{errors.push(e);console.error(e)});
    page.on('console',m=>{if(m.type()==='error'||/^(已切换|cue )/.test(m.text()))console.log(m.text().slice(0,280))});
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(Error('Network request'))});
    await page.goto(url);
    await page.waitForFunction(()=>window.unitReady);
    const active=await page.evaluate(()=>window.seaUnit.renderer.active());
    assert(active,'WebGL 2 required for cinematography');
    const duration=unit==='play'?await page.evaluate(()=>window.stageLengths):shots;
    const selection=options.length?options:Object.keys(duration);
    console.log('Edge',browser.version(),width,height,unit,selection.length);
    for(const name of selection){
      assert(duration[name],'Unknown take '+name);
      await camera(page,name,duration[name]);
      if(errors.length)throw errors[0];
      if(unit==='play'&&name!==selection.at(-1)){
        await page.reload();await page.waitForFunction(()=>window.unitReady);
      }
    }
    await ctx.close();
  }finally{await browser.close()}
}
shoot().catch(e=>{console.error(e);process.exitCode=1});
