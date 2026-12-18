// Controller rehearsals at 1/60 s. Only the world canvas is filmed. The
// anchorage, payload and unlocked repertoire are isolated scene fixtures.
window.stageLengths={
  bridge:5, sunrise:4, casting:12, circuit:3, deep:4, lanternTank:4,
  wreck:12, ensemble:5, gulls:9, race:8, market:3, titles:9.5, drop:1.75
};
const stepTime=1/60;
let stagePaint;
window.prepareStage=async ({name})=>{
  Math.random=seedRandom(6257);
  const {view:v,renderer}=window.seaUnit;
  const s=p.sea;
  keys.clear();
  Object.assign(s,{open:15,perfect:15,clock:480,levels:[2,1,1,2,2],inkStyle:0,buoys:15});
  v.postcard=true;
  v.shot={focus:12,iris:2.8,glow:.15,exposure:.02,flash:0};
  Object.assign(v,{gates:[1,1,1,1],dusk:0,rain:0,mist:0,flow:0,gust:0,weather:{yaw:.81,strength:.35}});
  p.sound=false;
  p.motion=false;
  p.quality='fine';
  game.paused=false;
  anim=game.time=0;
  waterCut=null;
  function locate(x,z,yaw=0){
    Object.assign(s,{x,z,yaw});
    Object.assign(v,{x,z,yaw});
  }
  const key=(code,down)=>down?keys.add(code):keys.delete(code);
  function moveStage(stage,ticks){
    for(let j=0;j<ticks;j++){anim+=stepTime;stage.tick(stepTime);}
  }
  switch(name) {
    case 'drop':
    case 'titles':
      stagePaint=makePlate(name);
      break;
    case 'bridge':
    case 'sunrise': {
      const night=name==='bridge';
      if(night)locate(172,215);else locate(-15,-28);
      s.clock=night?1205:480;
      quay();
      if(game.mode!=='fish')throw Error('quay not available');
      waterCut=null;
      anim=2.3;
      stagePaint=(t,u,i)=>{
        if(!night&&i===79)startCast([.71,.57]);
        tickFishing(stepTime);
        const k=night?1.26-.26*smooth(u):1.03+.34*u;
        ctx.save();
        ctx.translate((1-k)*W*(night?.14:.22),(1-k)*H*(night?.62:.57));
        ctx.scale(k,k);
        paintFishery(ctx,stepTime);
        ctx.restore();
      };
      break;
    }
    case 'casting': {
      locate(0,-41);
      s.levels=[0,0,0,0,1];
      s.baited=true;s.chum=1;
      s.open=0;
      v.gates=[0,0,0,0];
      const rod=makeAngler(v,-1,()=>{});
      let held=false;
      stagePaint=(t,u,i)=>{
        if(i===15)rod.press([.467,.649],1);
        if(i===63)rod.release();
        const text=$('rodAction').textContent+' '+$('rodDetail').textContent;
        if(text.includes('扬竿！')){rod.press(null,1);console.log('cue hook',t);}
        if(!$('pullUI').hidden){
          const stress=Number.parseFloat($('lineNeedle').style.left);
          const pull=(held&&stress<68)||stress<35;
          if(pull!==held){
            if(pull)rod.press(null,1);else rod.release();
            held=pull;
          }
          key('KeyA',text.includes('左扳'));
          key('KeyD',text.includes('右扳'));
          key('KeyS',text.includes('跃水'));
        }
        v.time=4+t;
        rod.tick(stepTime);
        const k=1+.5*smooth(clamp((t-4.62)/1.37));
        ctx.save();
        ctx.translate(W*(1-k)*.5,H*(1-k)*.49);
        ctx.scale(k,k);
        renderer.paint(ctx,v);
        rod.paint(ctx);
        ctx.restore();
      };
      break;
    }
    case 'circuit': {
      locate(0,7);
      s.open=0;v.gates=[0,0,0,0];
      const lock=makeRiver(0,gatePlans()[0]);
      const path=[1,2,3,4,4,7];
      stagePaint=(t,u,i)=>{
        v.time=4+t;
        renderer.paint(ctx,v);
        const turn=(i-15)/21;
        if(Number.isInteger(turn)&&path[turn]!==undefined){
          const square=path[turn];
          lock.turn(square%3,floor(square/3),[1,3,7].includes(square)?-1:1);
        }
        if(i===172&&!lock.won)throw Error('Incomplete circuit');
        ctx.fillStyle='#010e22ac';ctx.fillRect(0,0,W,H);
        const side=H*lerp(1.3,.87,smooth(clamp(t/2.25)));
        ctx.save();ctx.translate(W*.5,H*.5);ctx.rotate(-.078*(1-u)**3);
        lock.draw(ctx,game.time,-side/2,-side/2,side,null);
        ctx.restore();
      };
      break;
    }
    case 'deep':
    case 'lanternTank': {
      const room=name==='deep'?2:1;
      const ids=room===2?[3,7,10,11,20,21,23]:[12,13,14,15,16,17,18,19,22];
      Object.assign(s,{showcase:room,tanks:7,decor:4095,exhibits:arrayOf(24,i=>ids.includes(i)?room+1:0)});
      for(const id of ids)Object.assign(p.records[id],{n:2,best:45});
      const tank=makeTank();tank.resize();moveStage(tank,125);
      stagePaint=(t,u,i)=>{
        if(i>15&&i<77)tank.move([.52+sin(t*4)*.18,.38]);
        tank.tick(stepTime);
        const k=room===2?1.28-u*.23:1+u*.25;
        ctx.save();ctx.translate(W*(1-k)*.5,H*(1-k)*.42);ctx.scale(k,k);
        tank.paint(ctx);ctx.restore();
      };
      break;
    }
    case 'wreck': {
      diveSite=6;
      locate(caches[6].x,caches[6].z);
      p.gear[3]=3;
      const dive=makeDive();dive.resize();
      stagePaint=(t,u,i)=>{
        const mark=$('key2').hidden||$('key2').classList.contains('off')?$('mark2'):$('key2');
        const dx=(parseFloat(mark.style.left)-parseFloat($('subMarker').style.left||'7'))*35.2;
        const depth=parseFloat($('diveDepth').textContent)||7;
        const desired=Number($('diveHint').textContent.match(/(\d+) m/)?.[1]||29);
        key('KeyD',dx>35);key('KeyA',dx< -35);
        key('KeyS',depth<desired-4);key('KeyW',depth>desired+4);
        if(i===160||i===554)dive.button('ping');
        dive.tick(stepTime);
        if(i%30===0&&i>480)console.log('cue depth',t,depth,desired,$('diveHint').textContent);
        const k=1.06+.21*sin(u*PI)+.46*smooth(clamp((t-9)/3));
        ctx.save();ctx.translate(W*(1-k)*.78,H*(1-k)*(.29+.54*smooth(clamp((t-8)/3))));ctx.scale(k,k);
        dive.paint(ctx);ctx.restore();
      };
      break;
    }
    case 'ensemble': {
      trackChoice=1;together=false;songDensity=2;s.backdrop=2;
      const stage=makeConcert();
      stage.resize();
      await Promise.resolve();
      const tune=setlist[trackChoice],beat=60/tune.tempo;
      const events=concertNotes().flatMap(n=>[
        [n.at,true,n.lane],[n.at+(n.len||.046),false,n.lane]
      ]).sort((a,b)=>a[0]-b[0]);
      const start=.13+64*beat;
      let clock=-max(1.95,4*beat);
      const play=target=>{
        while(clock<target-1e-8){
          const dt=min(target-clock,stepTime);
          clock+=dt;anim+=dt;stage.tick(dt);
          while(events[0]?.[0]<=clock+.004){
            const [,on,lane]=events.shift();
            const event={code:['KeyD','KeyF','KeyJ','KeyK'][lane]};
            if(on)stage.key(event);else stage.keyup(event);
          }
        }
      };
      play(start);
      stagePaint=t=>{play(start+t*120/tune.tempo);stage.paint(ctx);};
      break;
    }
    case 'gulls': {
      const stage=makeFestival(W,H,'answer',1);
      stagePaint=(t,u)=>{
        const time=t+7.6,beat=Math.exp(-mod(time*1.65,1)*5);
        const response=clamp(.5+.55*sin(time*2.26));
        const energy=[beat*response,beat*(1-response)];
        stage(ctx,time,energy,.93,null,null,.52);
        drawLetterBirds(ctx,W,H,time,.47+.46*u,beat);
      };
      break;
    }
    case 'race': {
      locate(-165,201,PI);
      s.inkStyle=1;s.seaSilk=2;
      Object.assign(v,{postcard:false,previewInk:1});
      expedition.button('gale');
      if(!v.race)throw Error('Race not ready');
      key('KeyW',true);
      stagePaint=(t,u,i)=>{
        const point=v.race.points[v.race.index];
        const delta=wrapSea(bearingOf(v,point)-v.yaw);
        key('KeyA',delta<-.04);key('KeyD',delta>.04);
        if(i===41||i===272)expedition.key({code:'Space'});
        expedition.tick(stepTime);
        expedition.paint(ctx);
      };
      break;
    }
    case 'market': {
      locate(-15,-28);
      p.town=[4,-1,2,5,1,7,0,8,6,-1,3,9,-1,-1,-1,-1];
      p.coins=4300;
      const town=makeTown();town.resize();
      town.button('dusk');town.button('pageant');town.button('dress',2);
      moveStage(town,43);
      stagePaint=(t,u)=>{
        town.tick(stepTime);
        const k=1.05+.27*(1-u);
        ctx.save();ctx.translate(W*(1-k)*.5,H*(1-k)*.43);ctx.scale(k,k);
        town.paint(ctx);ctx.restore();
      };
      break;
    }
    default:throw Error(name);
  }
};
window.takeStage=(name,t,u,i)=>{
  game.time+=stepTime;
  anim+=stepTime;
  ctx.save();
  stagePaint(t,u,i);
  ctx.restore();
  return canvas;
};
