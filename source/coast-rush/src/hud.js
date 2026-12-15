import {viewport} from './viewport.js';
import {rpm} from './music.js';import {clock} from './data.js';import {icon} from './icons.js';import {cos,sin,PI,TAU,clamp,rng} from './core.js';
const $=s=>document.getElementById(s),gold='#ffd324',aqua='#4cf6ff',white='#fffdfa';
const F=`Bahnschrift,Arial,sans-serif`;
export function hud(g){
 const r=g.race,route=r.route,p=r.p,nav=$('navmap').getContext('2d'),dial=$('speed').getContext('2d'),rush=$('trail').getContext('2d');let rng0=rng(331);
 const lines=Array.from({length:48},()=>[rng0(.6,1.39),rng0(0,TAU),rng0(.05,.33),rng0(.2,.9)]);
 let flash=0,splitTime=0,btn=0,lastNum='',lastPop='',turnClock=0,lastTurn='',capture=0,hit=0,passed=0;
 function msg(text,t=1.1){$('hint').textContent=text;flash=t}
 function event(k,a){switch(k){case 'launch':msg('完美起步！');break;case 'recover':msg('已回到赛道');break;case 'release':msg(a.large?'超级漂移 · 强力短喷':'漂移短喷',.76);break;case 'pad':msg('氮气补给  +21',.77);break;case 'pass':passed=.6;break;case 'wall':hit=.27;break;case 'split':splitTime=2.39;$('split').textContent='S'+a.n+'　'+(a.delta!=null?(a.delta>0?'+':'')+a.delta.toFixed(3):clock(r.time));$('split').style.color=a.delta>0?'#ff8654':aqua;break}}
 function drawNav(){let c=nav;c.clearRect(0,0,430,420);const pts=r.route,at=pts.at(p.d),a=at.a,scale=.811;const project=(d,x=0)=>{let [X,_,Z]=pts.xyz(d,x),u=X-at.x,z=Z-at.z;return [213+scale*(u*cos(a)+z*sin(a)),306+scale*(-u*sin(a)+z*cos(a))]};
  c.lineCap='round';c.lineJoin='round';let range=Math.min(route.length,p.d+351),start=Math.max(0,p.d-113);
  c.beginPath();for(let d=start;d<range;d+=5)c.lineTo(...project(d));c.lineTo(...project(range));
  function line(w,col){c.lineWidth=w;c.strokeStyle=col;c.stroke()}
  line(27,'#0a1329da');line(21,'#e7f1ff');line(12,'#58627c');
  if(route.length<r.p.d+351){let [u,v]=project(route.length);for(let i=0;i<6;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#111834':'white';c.fillRect(u+(i-3)*7,v+(j-1)*7,7,7)}}
  for(let a of r.pads)if(a.d>=start&&a.d<=range){let [x,y]=project(a.d,a.x);c.fillStyle=aqua;c.fillRect(x-6,y-9,12,18)}
  for(let v of r.ai){if(v.d<start||v.d>range)continue;let [x,y]=project(v.d,v.x*1.9);c.beginPath();c.arc(x,y,8.333,0,TAU);c.fillStyle='#ff6552';c.fill();line(3,'#24192c')}
  let echo=r.echo();if(g.p.ghost&&echo&&Math.abs(echo.d-p.d)<325){c.beginPath();c.arc(...project(echo.d,echo.x*1.9),9,0,TAU);c.fillStyle=aqua;c.fill()}
  c.save();c.translate(...project(p.d,p.x*1.9));c.rotate(p.angle*.72);c.beginPath();c.moveTo(0,-21);c.lineTo(16,17);c.lineTo(0,10);c.lineTo(-16,17);c.closePath();line(10,'#0b1225');c.fillStyle=gold;c.fill();c.restore();
  c.globalCompositeOperation='destination-in';let grd=c.createRadialGradient(216,221,114,216,221,220);grd.addColorStop(0,'#000');grd.addColorStop(.72,'#000');grd.addColorStop(1,'#0000');c.fillStyle=grd;c.fillRect(0,0,430,420);c.globalCompositeOperation='source-over';
 }
 function drawDial(){let c=dial,n=rpm(p.v),v=Math.round(p.v*3.6);c.clearRect(0,0,570,438);c.save();c.translate(300,254);c.transform(1,0,-.13,1,0,0);
  let grad=c.createRadialGradient(0,0,13,0,0,228);grad.addColorStop(0,'#09142aa1');grad.addColorStop(.72,'#09132d61');grad.addColorStop(1,'#09142e00');c.fillStyle=grad;c.fillRect(-250,-235,500,410);
  function arc(a,b,width,color,rad=187){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,rad,a,b);c.stroke()}
  let start=-PI*1.096,step=PI*1.19/44;arc(start,start+step*44,27,'#0c1632aa');
  for(let j=0;j<44;j++)arc(start+j*step,start+(j+.83)*step,j%5?17:24,j<n.n*44?(j>=36?'#ff532f':p.gas?aqua:white):j>=36?'#b25450':'#bac6d65c');
  c.textAlign='center';c.fillStyle=white;c.font='140px Impact,Arial Black,sans-serif';c.fillText(String(v).padStart(3,'0'),0,23,301);
  c.fillStyle=gold;c.fillRect(-116,44,57,47);c.fillStyle='#0b1630';c.font=`900 43px ${F}`;c.fillText(n.gear,-87,83);
  c.font=`bold 39px ${F}`;c.fillStyle=white;c.fillText('KM/H',34,83);
  c.fillStyle='#06102bcd';c.fillRect(-215,114,425,46);c.fillStyle=p.energy>0?aqua:'#758ea3';c.beginPath();for(let [x,y] of [[-187,118],[-164,118],[-176,133],[-163,133],[-194,160],[-184,140],[-198,140]])c.lineTo(x,y);c.fill();
  for(let i=0;i<24;i++){c.fillStyle=i<p.energy*.24?(p.gas?'#f3ffff':aqua):'#42576a';c.fillRect(-150+i*14.41,124,12.95,25)}
  c.restore()
 }
 function speedLines(t){const c=rush,W=rush.canvas.width,H=rush.canvas.height;let amount=g.p.motion?clamp(p.boost*.76+Math.max(0,p.v-58)*.008):0;
  if(!amount&&!hit&&!capture)return;c.clearRect(0,0,W,H);capture=amount+hit;
  if(amount){c.save();c.translate(W/2,H*.463);for(let [a,b,l,u] of lines){let r=(a+t*1.82)%1,bx=cos(b)*W*.61,by=sin(b)*H*.65;let start=.49+.56*r;c.strokeStyle=`rgba(192,247,255,${amount*r*u})`;c.lineWidth=1.7*r+.12;c.beginPath();c.moveTo(bx*start,by*start);c.lineTo(bx*(start+l),by*(start+l));c.stroke()}c.restore()}
  if(hit>0){let g=c.createRadialGradient(W/2,H/2,H*.125,W/2,H/2,W*.592);g.addColorStop(0,'#ff4e2c00');g.addColorStop(.4,'#ff4e2c00');g.addColorStop(1,`rgba(255,75,35,${hit*1.67})`);c.fillStyle=g;c.fillRect(0,0,W,H)}
 }
 function count(n,go=false){let c=$('count');if(n===lastNum)return;c.className='';c.textContent=lastNum=n;void c.offsetWidth;if(n)c.className=go?'go reveal':'reveal'}
 function draw(dt,t,finish){
  const k=Math.min(1,Math.sqrt(1280000/(viewport.width*viewport.height))),w=Math.floor(k*viewport.width),h=Math.floor(k*viewport.height);
  if(rush.canvas.width!==w||rush.canvas.height!==h){rush.canvas.width=w;rush.canvas.height=h}
  drawDial();drawNav();hit=Math.max(0,hit-dt);speedLines(t);
  if(!r.finish){if(r.count>0)count(r.count>3?'':`${Math.ceil(r.count)}`);else if(r.time<.89)count('GO!',true);else count('');}
  else count(finish<1.3?'FINISH!':'',true);
  if(r.mode!=='time'&&$('rank').textContent!==String(r.rank)){$('rank').textContent=r.rank;$('rank').animate([{scale:1.35,color:'#fff'},{scale:1,color:gold}],{duration:380})}
  const progress=clamp(p.d/route.length);$('pct').textContent=Math.floor(progress*100)+'%';$('dist').textContent=(Math.max(0,route.length-p.d)/1000).toFixed(2)+' KM';$('prg').style.width=progress*100+'%';$('time').textContent=clock(p.finish||r.time);
  if((flash-=dt)<=0)$('hint').textContent='';if((splitTime-=dt)<=0)$('split').textContent='';passed-=dt;
  const launch=document.querySelector('.auto-drive [data-pad=gas]');
  if(launch&&launch.hidden!==(r.count<=0))launch.hidden=r.count<=0;
  const showTip=!p.dir&&(r.count>0||r.time<4.7||p.v<1&&r.time>1);
  $('tip').textContent=showTip?(g.touch?(g.p.steering?'左右转向':'横滑转向')+'　·　'+(g.p.auto?'自动油门':'按住油门'):(!g.p.auto?'W 油门　　':'自动油门　　')+'A / D 转向　　空格 漂移　　Shift 氮气'):'';
  $('pop').textContent=p.gas?'NITRO':p.draft>.48?'尾流蓄能':passed>0&&r.time>2?'超越！':'';
  if(p.dir&&p.driftTime>.14){$('drifting').innerHTML=`漂移　${p.driftTime.toFixed(1)}s${p.drift>.68?'　·　松开短喷':''}<i><u style="width:${clamp(p.drift/.68)*100}%;background:${p.drift>1.4?aqua:gold}"></u></i>`}else $('drifting').textContent='';
  const district=route.stages.find(([d])=>p.d>=d&&p.d<d+144);
  const sign=$('district');
  if(sign){let text=district?district[1]:'';if(sign.textContent!==text){sign.textContent=text;sign.classList.toggle('display',!!text)}}
  if((turnClock-=dt)<=0){turnClock=.13;let steep=0,dist=0;for(let j=16;j<Math.max(76,p.v*2.25);j+=8){let k=route.at(p.d+j).k;if(Math.abs(k)>Math.abs(steep)){steep=k;dist=j}}
   let next=Math.abs(steep)>.0066&&p.v>18&&p.d+dist<route.length?(Math.abs(steep)>.009?'急弯':'长弯'):'';if(next!==lastTurn){$('turn').innerHTML=next?icon('turn')+next:'';lastTurn=next}$('turn').className=steep<0?'reverse':''}
 }
 return {draw,event,msg}
}
