import {icon} from './icons.js';
import {viewport} from './viewport.js';

// Two large hit areas double as one continuous, self-centering thumb wheel.
// The rim rotates under the thumb. The hit areas themselves never move.
const rim=`<svg class="rim" viewBox="0 0 120 120" aria-hidden="true">
 <circle cx="60" cy="60" r="52" fill="none" stroke="#071523" stroke-width="13"/>
 <circle cx="60" cy="60" r="56" fill="none" stroke="#edf9ff" stroke-opacity=".8" stroke-width="1.6"/>
 <circle cx="60" cy="60" r="47" fill="none" stroke="#a7cfdf" stroke-opacity=".42" stroke-width="1.6"/>
 <path fill="#051728" stroke="#a7cfdf" stroke-opacity=".5" d="M11 51L45 47Q60 40 75 47L109 51V66L80 68Q72 69 68 86L67 108H53L52 86Q48 69 40 68L11 66Z"/>
 <path stroke="currentColor" fill="none" stroke-width="3" d="M13 49L36 47M107 49L84 47M60 84L60 106"/>
 <circle cx="60" cy="60" r="17" fill="#132e41" stroke="#547280"/>
 <path fill="currentColor" d="M53 55H57L53 65H49ZM60 55H64L60 65H56ZM67 55H71L67 65H63ZM56 3H64V17H56Z"/>
 </svg>`;
export function drivingPads(p,roam=false){
 const pad=(key,label,symbol,txt='')=>`<button type="button" class="pad" data-pad="${key}" aria-label="${label}" aria-pressed="false">${symbol?icon(symbol):''}${txt?`<b>${txt}</b>`:''}</button>`;
 return `<div class="driver-pads ${roam?'tour-pads':'race-pads'} ${p.steering===1?'arrows':'wheel'} ${!roam&&p.auto?'auto-drive':''}">
  <div class="steering" role="group" aria-label="转向">${rim}${pad('left','向左','left')}${pad('right','向右','right')}</div>
  <div class="pedals">
   ${pad('brake',roam?'刹车与倒车':'刹车',roam?'down':'park',roam?'倒车':'刹车')}
   ${pad('gas','油门','up',!roam&&p.auto?'起步':'油门')}
   ${pad('drift',roam?'手刹':'漂移',roam?'park':'turn',roam?'手刹':'漂移')}
   ${pad('nitro',roam?'加速':'氮气','lightning',roam?'加速':'氮气')}
  </div></div>`
}

export function bindPads(root){
 const fingers=new Map(),pressed=new Set();
 let turn=0,steering=null,nativeTouch=false;
 const padAt=target=>target.closest?.('.driver-pads [data-pad]');
 function begin(id,pad,point){
  const wheel=pad.closest('.steering');
  const hit={key:pad.dataset.pad,axis:0};
  fingers.set(id,hit);
  if(wheel){
   const rect=wheel.getBoundingClientRect();
   hit.center=viewport.turned?rect.top+rect.height/2:rect.left+rect.width/2;
   hit.radius=(viewport.turned?rect.height:rect.width)/2;
   hit.digital=wheel.parentElement.classList.contains('arrows');
   steering=wheel;
   move(id,point)
  }else if(hit.key==='gas'||hit.key==='drift'){
   // A thumb can hold the original pedal and sweep onto a second one.
   // Use a small inset on the second key to ignore shaky fingers.
   hit.neighbours=[];
   for(const other of pad.parentNode.querySelectorAll('[data-pad=nitro],[data-pad=drift]')){
    if(other===pad)continue;
    const r=other.getBoundingClientRect();
    hit.neighbours.push({key:other.dataset.pad,x:r.left+r.width/2,y:r.top+r.height/2,r:r.width*.43})
   }
  }
 }
 function move(id,point){
  const hit=fingers.get(id);
  if(hit.neighbours){
   hit.extra=hit.neighbours.find(h=>Math.hypot(h.x-point.clientX,h.y-point.clientY)<h.r)?.key;
   return
  }
  if(!hit.radius)return;
  const x=((viewport.turned?point.clientY:point.clientX)-hit.center)/hit.radius;
  const offset=Math.abs(x);
  hit.axis=offset<.08?0:Math.sign(x)*(hit.digital?1:Math.min(1,(offset-.08)/.54));
  hit.key=hit.axis<0?'left':hit.axis>0?'right':''
 }
 function sync(){
  pressed.clear();turn=0;
  // Opposing directions cancel. Multiple fingers on one pedal share it
  // until the last one lifts. Sliding a pedal finger never steals another.
  let left=0,right=0;
  for(const hit of fingers.values()){
   if(hit.key)pressed.add(hit.key);
   if(hit.extra)pressed.add(hit.extra);
   left=Math.min(left,hit.axis);right=Math.max(right,hit.axis)
  }
  turn=left+right;
  if(steering){
   steering.style.setProperty('--turn',turn*92+'deg');
   if(!left&&!right&&!fingers.size)steering=null
  }
  for(const pad of root.querySelectorAll('.driver-pads [data-pad]')){
   const on=pressed.has(pad.dataset.pad);
   if(pad.classList.contains('pressed')===on)continue;
   pad.classList.toggle('pressed',on);pad.setAttribute('aria-pressed',String(on))
  }
 }
 function clear(){
  fingers.clear();sync();steering=null
 }
 // Native touch identifiers outlive a pointer capture lost to a second
 // contact on some mobile browsers. Handle each changed contact separately.
 function touch(e){
  const start=e.type==='touchstart',moving=e.type==='touchmove';
  let changed=false,handled=false;
  for(const point of e.changedTouches){
   const id='t'+point.identifier;
   if(start){
    const pad=padAt(point.target);
    if(!pad)continue;
    begin(id,pad,point);
   }else if(!fingers.has(id))continue;
   else if(moving){
    handled=true;
    if(!fingers.get(id).radius&&!fingers.get(id).neighbours)continue;
    move(id,point)
   }else fingers.delete(id);
   changed=handled=true
  }
  if(handled&&e.cancelable)e.preventDefault();
  if(changed)sync()
 }
 // Use one event stream per device. A real touchstart wins over its
 // earlier pointerdown. Pointer-only touchscreens, mice and pens also work.
 root.addEventListener('touchstart',e=>{
  if(!nativeTouch){
   nativeTouch=true;
   for(const [id,f] of fingers)if(f.pointerTouch)fingers.delete(id)
  }
  touch(e)
 },{passive:false});
 for(const type of ['touchmove','touchend','touchcancel'])root.addEventListener(type,touch,{passive:false});
 root.addEventListener('contextmenu',e=>{if(padAt(e.target))e.preventDefault()});
 root.addEventListener('pointerdown',e=>{
  const pad=padAt(e.target);
  if(!pad||e.button!==0||e.pointerType==='touch'&&nativeTouch)return;
  e.preventDefault();
  begin(e.pointerId,pad,e);
  fingers.get(e.pointerId).pointerTouch=e.pointerType==='touch';
  if(pad.setPointerCapture&&pad.isConnected)pad.setPointerCapture(e.pointerId);
  sync()
 });
 document.addEventListener('pointermove',e=>{
  if(fingers.has(e.pointerId)){move(e.pointerId,e);sync()}
 });
 for(const type of ['pointercancel','pointerup','lostpointercapture'])document.addEventListener(type,e=>{
  if(fingers.delete(e.pointerId))sync()
 });
 return {pressed,clear,get turn(){return turn}}
}
