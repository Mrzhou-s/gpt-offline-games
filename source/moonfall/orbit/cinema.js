// Final colour pass. The depth target, highlights and composite are shared by
// the two scenes. Never allocate a second scene on reduced-quality paths.
const lensDown=`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D frame;
uniform vec2 px;
out vec4 color;
void main(){
 vec2 p=uv*.5+.5;
 vec3 a=texture(frame,p+px).rgb+texture(frame,p-px).rgb;
 a+=texture(frame,p+vec2(px.x,-px.y)).rgb+texture(frame,p+vec2(-px.x,px.y)).rgb;
 a*=.25;
 float m=max(a.r,max(a.g,a.b));
 color=vec4(a*smoothstep(.59,.94,m),1.);
}`;
const lensFinal=`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D frame,flare;
uniform vec2 px;
out vec4 color;
void main(){
 vec2 p=uv*.5+.5,dx=vec2(px.x,0.),dy=vec2(0.,px.y);
 vec3 src=texture(frame,p).rgb;
 // Detect thin diagonal edges. Avoid filtering fine, low-contrast regolith.
 vec3 n=texture(frame,p+dy).rgb,s=texture(frame,p-dy).rgb;
 vec3 e=texture(frame,p+dx).rgb,w=texture(frame,p-dx).rgb;
 vec3 lo=min(src,min(min(n,s),min(e,w))),hi=max(src,max(max(n,s),max(e,w)));
 float edge=smoothstep(.13,.53,dot(hi-lo,vec3(.24,.64,.12)));
 src=mix(src,(n+s+e+w)*.25,edge*.34);
 vec3 bloom=texture(flare,p).rgb*.19;
 for(int i=0;i<8;i++){
   float t=float(i)*.785398;
   vec2 off=vec2(cos(t),sin(t))*px;
   bloom+=texture(flare,p+off*4.6).rgb*.056+texture(flare,p+off*13.).rgb*.042;
 }
 src+=bloom*(.38-.11*src);
 float vignette=dot(uv,uv)*.5;
 src*=1.-.24*vignette*vignette;
 src=max(src-.012,vec3(0.))*1.057;
 src+=vec3(.003,.009,.023)*max(0.,1.-src.g*2.4);
 src/=1.+.86*max(src-.82,vec3(0.));
 // Interleaved grain is spatially stable, including while paused.
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
 color=vec4(src+(grain-.5)*.009,1.);
}`;
class LensPass{
 constructor(r){this.renderer=r;this.targets=[];this.active=false}
 release(){
   const g=this.renderer.g;
   for(const t of this.targets){g.deleteTexture(t.tex);g.deleteFramebuffer(t.fb);if(t.depth)g.deleteRenderbuffer(t.depth)}
   this.targets.length=0;
 }
 allocate(w,h,depth){
   const g=this.renderer.g,fb=g.createFramebuffer(),tex=g.createTexture();
   const t={fb,tex,w,h};this.targets.push(t);
   g.bindFramebuffer(g.FRAMEBUFFER,fb);g.activeTexture(g.TEXTURE5);
   g.bindTexture(g.TEXTURE_2D,tex);g.texStorage2D(g.TEXTURE_2D,1,g.RGBA8,w,h);
   for(const [k,v] of [[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);
   g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tex,0);
   if(depth){
     t.depth=g.createRenderbuffer();g.bindRenderbuffer(g.RENDERBUFFER,t.depth);
     g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT24,w,h);
     g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,t.depth);
   }
   if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('Optional camera pass not supported');
 }
 begin(w,h,level,skip=false){
   const r=this.renderer,g=r.g;
   this.active=level>=2&&!skip&&!this.disabled;
   if(!this.active){
     if(level<2&&this.targets.length)this.release();
     g.bindFramebuffer(g.FRAMEBUFFER,null);return;
   }
   if(this.targets[0]?.w!==w||this.targets[0]?.h!==h){
     this.release();
     try{
       if(!r.programs.lens){r.compile('bloom',skyVS,lensDown);r.compile('lens',skyVS,lensFinal)}
       this.allocate(w,h,true);this.allocate(Math.ceil(w/4),Math.ceil(h/4),false);
     }catch{
       this.release();this.disabled=true;this.active=false;g.bindFramebuffer(g.FRAMEBUFFER,null);return;
     }
   }
   g.bindFramebuffer(g.FRAMEBUFFER,this.targets[0].fb);
 }
 end(){
   if(!this.active)return;
   const r=this.renderer,g=r.g,[scene,small]=this.targets;
   g.disable(g.DEPTH_TEST);g.disable(g.BLEND);g.bindVertexArray(null);
   const pass=(prog,fb,w,h)=>{
     g.bindFramebuffer(g.FRAMEBUFFER,fb);g.viewport(0,0,w,h);g.useProgram(prog.p);
     g.uniform2f(prog.u.px,1/scene.w,1/scene.h);g.uniform1i(prog.u.frame,5);
     if(prog.u.flare)g.uniform1i(prog.u.flare,6);
     g.drawArrays(g.TRIANGLES,0,3);
   };
   g.activeTexture(g.TEXTURE5);g.bindTexture(g.TEXTURE_2D,scene.tex);
   pass(r.programs.bloom,small.fb,small.w,small.h);
   g.activeTexture(g.TEXTURE6);g.bindTexture(g.TEXTURE_2D,small.tex);
   pass(r.programs.lens,null,scene.w,scene.h);g.enable(g.DEPTH_TEST);
 }
}

// Title, flight reel and training use the real scene renderer, not captured frames.
// Keep free flight, challenges, the tour and their controls suspended underneath.
let front='',frontTime=0,frontLast=-1,movieTrack=null,movieAudio=null,heroCraft=null;
function switchFront(name){
 front=name;frontTime=0;frontLast=-1;
 $('orbit').classList.toggle('inFront',!!name);
 for(const [id,mode] of [['titleScreen','menu'],['reel','film'],['school','school']]){
   toggle(id,name===mode);
 }
 $('orbit').inert=!!name;
 if(movieAudio){
   const clock=audio.ctx.currentTime;
   movieAudio.gain.cancelScheduledValues(clock);movieAudio.gain.setTargetAtTime(0,clock,.045);movieAudio=null;
 }
 if(name){
   stop();dirty=true;heroCraft=O.create(getWorld(0));renderer.load(getWorld(0));
 }else{
   renderer.load(w);sync();invalidate();lastRaf=performance.now();
 }
 fit();quality.resetSamples();audio.update();
}
function homeMenu(){
 if(tour)leaveTour();
 if(school)school=null;
 if(pure)hideUI(false);
 opened()?.close();switchFront('menu');
 $('launchDeck').firstElementChild.textContent=s.n||drill?'返回座舱':'着陆任务';
 $('startLesson').focus({preventScroll:true});
}
function backToDeck(){switchFront('');$('play').focus({preventScroll:true})}
function bindCinema(){
 $('home').onclick=homeMenu;
 $('home').onkeydown=e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();e.stopPropagation();homeMenu()}};
 $('launchDeck').onclick=backToDeck;
 $('launchTrial').onclick=()=>{backToDeck();missionMenu(true)};
 $('launchTrip').onclick=()=>{backToDeck();enterTour()};
 $('qualityTitle').onclick=()=>$('displayGear').click();
 $('fullTitle').hidden=!document.fullscreenEnabled;
 $('fullTitle').onclick=()=>$('fullscreen').click();
 $('musicTitle').onclick=()=>$('audio').click();
 $('startLesson').onclick=$('teach').onclick=$('teachMenu').onclick=beginSchool;
 $('playFilm').onclick=startReel;$('skipFilm').onclick=homeMenu;
 bindSchool();
}
function frontKey(e){
 if(e.code==='Escape'){e.preventDefault();if(!e.repeat)front==='menu'?backToDeck():homeMenu();return}
 if(front==='school'){schoolKey(e);return}
 if(front!=='menu'||e.ctrlKey||e.metaKey||e.altKey)return;
 const buttons=Array.from(document.querySelectorAll('.launchButtons button'));
 const delta=e.code==='ArrowDown'?1:e.code==='ArrowUp'?-1:0;
 if(delta){
   e.preventDefault();buttons[(buttons.indexOf(document.activeElement)+delta+buttons.length)%buttons.length].focus();
 }else if(!e.repeat&&e.code==='KeyT')$('launchTrip').click();
}
function paintFront(dt,now){
 if(opened())return;
 if(front==='school'){schoolFrame(dt);return}
 const film=front==='film';
 if(!film&&(reduced||quality.level===0)&&!dirty)return;
 frontTime+=dt;
 if(!dirty&&now-frontLast<(film?0:quality.level<2?79:40))return;
 frontLast=now;dirty=false;
 if(film){
   if(movieAudio)frontTime=audio.ctx.currentTime-movieAudio.began;
   if(frontTime>=24){homeMenu();return}
   reelFrame(Math.max(0,frontTime));return;
 }
 const t=reduced?0:frontTime;
 const craft={...heroCraft,y:161+.29*Math.sin(.71*t),x:-113,z:346,
   p:.065+.02*Math.cos(t*.56),r:-.066+.027*Math.sin(.83*t),throttle:.46+.025*Math.sin(4.91*t)};
 const portrait=innerHeight>innerWidth;
 const cam={mode:0,hero:true,pitch:portrait?-.043:.01+.013*Math.cos(t*.25),
   yaw:(portrait?.28:.126)+.047*Math.sin(t*.186),zoom:1+.035*Math.sin(t*.33+.7)};
 renderer.render(craft,cam,t);
}
async function loadGlobe(){
 if(globe)return;
 const urls=$('tourData').content.textContent.split('|');
 const images=await Promise.all(urls.map(async url=>{const img=new Image();img.src=url;await img.decode();return img}));
 globe=new GlobeView(renderer,images);
}
// Five scenes, cut on musical bar lines. Camera parameters use scene time, not frame count.
const chapters=[[0,'地出','EARTHRISE'],[5,'东方海 · 星潮','MARE ORIENTALE'],[10,'月球背面','FAR SIDE'],[15,'曙光基地','AURORA'],[20,'泊月','MOONFALL']];
function reelFrame(t){
 const idx=chapters.findLastIndex(row=>row[0]<=t),[start,cn,en]=chapters[idx];
 const duration=idx===4?4:5,k=(t-start)/duration,l=O.smooth(0,1,k);
 const shade=Math.max(1-O.smooth(0,idx===0?.7:.19,k*duration),O.smooth(duration-(idx===4?.58:.22),duration,k*duration));
 $('reelShade').style.opacity=shade;
 $('chapter').style.opacity=O.smooth(.26,1,k*duration)*(1-O.smooth(duration-1.22,duration-.15,k*duration));
 put('chapterNo',String(idx+1).padStart(2,'0')+'   /   '+en);put('chapterName',cn);
 $('filmLine').style.transform='scaleX('+t/24+')';
 if(idx<3){
   const a=Luna.create();
   a.elapsed=t;a.cinema=true;
   if(idx===0){
     Luna.place(a,-19.7,-106+15*k,79);a.speed=62;a.height=38+k*9;
     a.zoom=.85+.12*l;a.look=.14-.09*l;a.pitch=-.082;a.mode=1;
   }else if(idx===1){
     Luna.place(a,-21+2*k,-103+7*k,78);a.height=24+l*12;a.speed=43;a.tide=true;
     a.look=-.45+.65*l;a.pitch=-.178-.031*l;a.pull=1.23-.49*l;a.offset=.23-.41*l;
   }else{
     Luna.place(a,-23+12*l,133-14*k,42+27*k);a.height=880+2060*l;
     a.speed=52;a.mode=1;a.pitch=.09*(1-l);a.light=2;a.sun=Luna.normal(27,-162);a.zoom=.93+.15*l;
   }
   globe.draw(a);
 }else{
   const n=movieTrack.commands.length;
   const state=movieTrack.frames[idx===3?Math.floor(n*(.09+.49*k)):Math.min(n,Math.floor(n*(.915+.114*k)))];
   const shot=idx===3?{fov:.418,d:25-6*l,yaw:.08-.74*l,pitch:.07+.066*l,x:-.24+.45*l,y:.025}:
    {fov:.419,d:23-3.85*l,yaw:-.85+.65*l,pitch:.32-.245*l,x:.26,y:.015};
   renderer.render(state,{mode:0,yaw:0,pitch:0,zoom:1,shot},state.n/HZ);
 }
}
async function startReel(){
 if(loadingTour)return;
 loadingTour=true;$('titleScreen').inert=true;
 try{
   if(audio.enabled)await audio.ctx.resume();
   await loadGlobe();movieTrack??=B.fly(getWorld(0));switchFront('film');lastRaf=performance.now();$('skipFilm').focus({preventScroll:true});
   if(audio.enabled)movieAudio=scoreReel(audio.ctx,audio.ctx.destination);
 }catch(err){console.error(err);homeMenu();$('playFilm').firstChild.after(' 短片暂不可用 ')}
 finally{loadingTour=false;$('titleScreen').inert=false}
}
// This same short, original score is renderable into an offline audio context for export.
function scoreReel(ctx,destination){
 const bus=ctx.createGain(),start=ctx.currentTime+.045;bus.began=start;bus.gain.value=1.22;bus.connect(destination);
 const layers=[[38,45,52,53,60],[34,41,48,53,57],[36,43,50,55,62],[33,40,48,52,59],[38,45,53,57,64]];
 const melody=[[69,76,81,79],[77,72,69,65],[67,74,79,86],[83,81,76,69],[74,81,88,86]];
 function note(n,t,d,level,attack,detune=0){
   const osc=ctx.createOscillator(),gain=ctx.createGain(),a=start+t;
   osc.frequency.value=440*2**((n-69)/12);osc.detune.value=detune;
   gain.gain.setValueAtTime(.00001,a);gain.gain.exponentialRampToValueAtTime(level,a+attack);
   gain.gain.exponentialRampToValueAtTime(.00001,a+d);
   osc.connect(gain);gain.connect(bus);osc.start(a);osc.stop(a+d+.06);
 }
 for(let i=0;i<layers.length;i++){
   const off=5*i;
   layers[i].forEach((n,j)=>{
     for(const cents of [-5,5])note(n,off+j*.083,8,.088-j*.012,1.56,cents);
     note(n+12,off+.08*j,6,.016,1.54);
   });
   melody[i].forEach((n,j)=>{
     const t=off+.45+[0,1.25,2.5,3.125][j];
     note(n,t,3.85,.085,.047);note(n+12,t,1.3,.024,.017);note(n,t+.42,3,.03,.12,4);
   });
   for(let j=0;j<8;j++)note(layers[i][j%3]+12,off+.625*j,.86,.038,.08);
 }
 bus.gain.setValueAtTime(1.22,start+21.6);bus.gain.linearRampToValueAtTime(0,start+23.92);
 return bus;
}
