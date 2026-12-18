// Preview the exact same sun, viewpoint and ship, not a canned postcard.
// The look is a rendering preference: it never equips upgrades or advances time.
const inkNames=['霞帆','月纱'];
const reedInk=v=>v.previewInk??p.sea.inkStyle;
function artButton(){
  const btn=$('helmSwitch');
  if(btn){
    btn.innerHTML=icon(p.sea.inkStyle?'moon':'sail');
    btn.title='航海画境 · '+inkNames[p.sea.inkStyle]+'　(V)';
  }
}
function frameAlbum(draw,v){
  if(!sheet.open)return;
  const i=p.sea.inkStyle;
  const shot=$('scenePreview');
  if(!shot)return;
  const off=surface(W,H);
  try{
    v.previewInk=i;v.postcard=true;
    const ctx=off.getContext('2d');
    if(!draw.paint(ctx,v))drawNautical(ctx,W,H,v,'deck');
    shot.width=W;shot.height=H;
    shot.getContext('2d').drawImage(off,0,0);
  }finally{delete v.previewInk;delete v.postcard;}
}
function studioScreen(){
  if(game.mode!=='passage'||!expedition?.frameAlbum)return;
  const i=p.sea.inkStyle;
  const word=i?'乌篷、青瓷和灰猫的斗笠。雾是青墨，月光沿着浪尖铺开。':'双面帆和一只爱追日落的橘猫。低头看浪，风正把碎金推向船尾。';
  panel('航海画境',
    tabs(['霞帆 · Codex','月纱 · Claude'],i,'setInk')+
    '<div class="folioView"><canvas id="scenePreview" aria-label="'+inkNames[i]+'实景预览"></canvas></div>'+
    '<div class="folioLegend"><b>'+seaRegion(p.sea)+'　'+localTime()+'</b><span>'+skyNames[skyAt(p.sea)]+'　'+tideWord()+'</span></div>'+
    desc(word)+
    actions(show('credits','创作手记'),command('snapScene',0,icon('camera')+' 保存海报'),command('close',0,'继续航行','confirm')),'seascapes');
  expedition.frameAlbum();
}
function snapScene(){
  const pic=$('scenePreview');
  if(!pic||!pic.width)return;
  const w=pic.width,h=pic.height,canvas=surface(w,h),c=canvas.getContext('2d');
  const unit=min(w,h),size=.061*unit;
  c.drawImage(pic,0,0);
  c.fillStyle=linear(c,0,h-size*3.95,0,h,'#0a153800','#08162ed8');c.fillRect(0,h-size*3.95,w,size*4);
  c.fillStyle='#ffefc8';c.font='740 '+size+'px Harbor';
  c.fillText(seaRegion(p.sea),.69*size,h-size*1.36);
  c.fillStyle='#fffcf0';c.font='540 '+size*.43+'px Harbor';
  const time='第 '+(localDay()+1)+' 日  '+localTime()+' · '+skyNames[skyAt(p.sea)];
  c.fillText(time,.72*size,h-size*.61);
  c.textAlign='right';c.fillText('归潮航记　/　'+inkNames[p.sea.inkStyle],w-size*.7,h-size*.61);
  c.strokeStyle='#fff1b66c';c.lineWidth=max(1,size*.034);
  c.strokeRect(size*.28,size*.28,w-size*.56,h-size*.56);
  saveImage(canvas,seaRegion(p.sea)+' · '+inkNames[p.sea.inkStyle]);
}
function setInk(id){
  if(game.mode!=='passage'||(id!==0&&id!==1))return;
  p.sea.inkStyle=id;save();artButton();studioScreen();
}
function riverLights(c,camera,view){
  if(view.race||view.festival||p.motion)return;
  const moon=reedInk(view),t=view.time;
  const luminous=moon||p.aurora;
  if(!luminous)return;
  const fog=view.mist||0;
  const rng=seedRandom(418);
  const box=28,unit=min(W,H);
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<54;i++){
    const x=view.x+mod(rng()*box-view.x+t*.28,box)-box*.5;
    const z=view.z+mod(rng()*box-view.z+t*.11,box)-box*.5;
    const a=rng()*TAU+t*.75;
    const y=.41+.77*rng()**2+.46*sin(a)+sin(t+i)*.2;
    const [cx,cy,d]=camera.screen(x+sin(a),y,z+cos(a));
    if(d<5||d>36||cx<0||cx>W||cy<0||cy>H||abs(cx-W*.5)<unit*.13&&cy>H*.44&&d>view.distance-2)continue;
    const size=clamp(unit*.032/d,.48,3.2);
    const power=(.49+.49*sin(t*2.3+i*18.55))*(1-fog*.57)*clamp((d-5)/7);
    const col=p.aurora?['#68aaff','#f993c0','#ffdc6e','#54ffff'][i%4]:i%3?'#70efdf':'#ffd35e';
    glow(c,cx,cy,size*4.4,col,power*.41);c.globalAlpha=power;
    if(i%5===1)sparkle(c,cx,cy,size*2.5,col,a*.27);
    else oval(c,cx,cy,size*.65,size*.67,col);
    c.globalAlpha=1;
  }
  c.restore();
}
