// Paper duet • Claude's folded swallows carry the cats' continuing dialogue.
const birdVerses=[['雾太浓，我只听见船铃响。','顺着铃声走，我把灯挑亮。'],['潮头翻银了，快拿竹筐来。','我先拎筐来，给你留条肥的。'],['夜里床板在抖，像有人哼歌。','是鲸路过，我们也轻轻应一声。'],['你的信被浪打湿，字都晕了。','夹在晾鱼绳上，风会替我们读。'],['涡门那边又响鼓，是在催船吗？','数着鼓点过，别看水，看我的灯。']];
function drawLetterBirds(c,w,h,t,q,beat){
const PI=Math.PI,S=Math.sin,C=Math.cos,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=v=>{v=cl(v,0,1);return v*v*(3-2*v)},k=w/1392;
q=cl(q,0,1);
const al=sm(q/.06)*sm((1-q)/.05),A={p:['#fff0d2','#f6b768','#d9743c','#a24a30'],g:'255,190,110'},B={p:['#eef6ff','#a5ccf5','#6385cf','#3a4d98'],g:'140,190,255'};
const pos=(d,u)=>{u=cl(u,0,1);const X=(u-.8)/.2,f=u<.8?.5*Math.pow(u/.8,1.3):.5+.162*(X-X*X/2),e=sm(f/.5),r=sm((f-.5)/.08),b=h*.004*S(t*4+d);return d>0?[w*(.13+.74*f),h*(.3-.1*e-.08*r)+b]:[w*(.87-.74*f),h*(.13+.07*e+.08*r)+b]};
const pg=(f,...p)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.fillStyle=f;c.fill()};
const st=(x,y,r)=>{c.beginPath();c.moveTo(x,y-r);c.quadraticCurveTo(x,y,x+r,y);c.quadraticCurveTo(x,y,x,y+r);c.quadraticCurveTo(x,y,x-r,y);c.quadraticCurveTo(x,y,x,y-r);c.fill()};
const nt=(x,y,s,a)=>{c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.ellipse(0,0,4*s,3*s,-.4,0,7);c.fill();c.fillRect(3*s,-12*s,1.3*s,12*s);c.beginPath();c.moveTo(4.3*s,-12*s);c.quadraticCurveTo(10*s,-9*s,8*s,-3*s);c.quadraticCurveTo(7*s,-8*s,4.3*s,-8*s);c.fill();c.restore()};
const D=[{d:1,p:A,o:B},{d:-1,p:B,o:A}];
c.save();c.globalAlpha=al;c.globalCompositeOperation='lighter';
const p0=pos(1,q),p1=pos(-1,q),M=[w*.5,h*.2],th=sm((q-.3)/.3)*(q<.8?1:sm((.95-q)/.15))*.5;
if(th>0){c.strokeStyle='rgba(255,236,205,'+th+')';c.lineWidth=1.5*k;c.setLineDash([7*k,9*k]);c.lineDashOffset=-t*40*k;c.beginPath();c.moveTo(p0[0],p0[1]);c.quadraticCurveTo(w*.5,(p0[1]+p1[1])/2-30*k,p1[0],p1[1]);c.stroke();c.setLineDash([])}
for(const o of D){const P=u=>pos(o.d,u),g=o.p.g;
for(let i=1;i<14;i++){const u=q-i*.015;if(u<0)break;const p=P(u);c.fillStyle='rgba('+g+','+.35*(1-i/14)+')';c.beginPath();c.arc(p[0],p[1]+3*k*S(i+t*3),(5-i*.3)*k,0,7);c.fill()}
const p=P(q),r=(55+14*beat)*k,gr=c.createRadialGradient(p[0],p[1],0,p[0],p[1],r);gr.addColorStop(0,'rgba('+g+',.3)');gr.addColorStop(1,'rgba('+g+',0)');c.fillStyle=gr;c.beginPath();c.arc(p[0],p[1],r,0,7);c.fill();
for(let j=0;j<16;j++){const b=.03+j*.045,a=(q-b)/.3;if(a<0||a>1)continue;const s=P(b),x=s[0]+C(j*2.1+o.d)*80*k*a,y=s[1]-(30+20*(j%4))*k*a+50*k*a*a,z=k*(.9+.2*(j%3));c.fillStyle='rgba('+g+','+.9*S(PI*a)+')';if(j%3<2)nt(x,y,z,.3*S(j*3+t*2));else st(x,y,(5+2*beat)*z)}}
const e=(q-.78)/.22;
if(e>0&&e<1){const z=1-(1-e)*(1-e),f=1-e;c.strokeStyle='rgba(255,236,205,'+.8*f+')';c.lineWidth=(1+4*f)*k;c.beginPath();c.arc(M[0],M[1],(10+80*z)*k,0,7);c.stroke();for(let i=0;i<18;i++){const a=i*PI/9+.3*S(i),r=(20+70*z*(1+.3*(i%3)))*k;c.fillStyle=i%2?'rgba(255,200,130,'+f+')':'rgba(150,200,255,'+f+')';if(i%3)st(M[0]+C(a)*r,M[1]+S(a)*r*.8,(4+3*(i%3))*k*f*2);else nt(M[0]+C(a)*r,M[1]+S(a)*r*.8,k*1.1*f,a)}const g=c.createRadialGradient(M[0],M[1],0,M[0],M[1],80*k);g.addColorStop(0,'rgba(255,248,230,'+.6*f*f+')');g.addColorStop(1,'rgba(255,248,230,0)');c.fillStyle=g;c.beginPath();c.arc(M[0],M[1],80*k,0,7);c.fill()}
c.globalCompositeOperation='source-over';
for(const o of D){const [x,y]=pos(o.d,q),[x2,y2]=pos(o.d,q+.01),L=o.p.p,E=(q<.8?o.p:o.o).p,ph=t*8+(o.d<0?2:0),wf=.15+.85*S(ph),w2=.15+.85*S(ph-.6),sp=5+4*S(ph/2);
c.save();c.translate(x,y);c.scale(o.d*k*1.48,k*1.48);c.rotate(cl(Math.atan2(y2-y,Math.abs(x2-x)),-.6,.6)*.7);
pg(L[2],10,-6,-30,-4,-46-8*w2,-8-54*w2);
pg(L[1],-6,-12,-54,-10-sp,-30,2);pg(L[3],-6,11,-54,13+sp,-30,2);
pg(L[0],36,3,-6,-12,-30,2);pg(L[2],36,3,-6,11,-30,2);
c.fillStyle=L[3];c.beginPath();c.arc(17,-1,2,0,7);c.fill();
c.strokeStyle='rgba(60,30,30,.25)';c.lineWidth=1;c.beginPath();c.moveTo(36,3);c.lineTo(-30,2);c.stroke();
pg(L[0],18,-5,-2,-4,-26-12*wf,-6-70*wf);pg(L[1],-2,-4,-22,-3,-26-12*wf,-6-70*wf);
c.fillStyle='rgba(255,255,255,.7)';for(let i=1;i<4;i++){c.beginPath();c.arc(-2-(24+12*wf)*i/4,-4-(2+70*wf)*i/4,1.6,0,7);c.fill()}
c.strokeStyle='rgba(255,246,220,.85)';c.lineWidth=1.2;c.setLineDash([3,2]);c.lineDashOffset=-t*8;c.beginPath();c.arc(-14-6*wf,-5-35*wf,7,0,7);c.stroke();c.setLineDash([]);
c.translate(33,9);c.rotate(.15*S(t*6));c.fillStyle='#fff6e4';c.fillRect(-11,0,22,15);pg(E[1],-11,0,11,0,0,9);c.fillStyle=E[3];c.beginPath();c.arc(0,9,2.6,0,7);c.fill();c.strokeStyle=E[2];c.lineWidth=1;c.strokeRect(-11,0,22,15);
c.restore()}
c.restore()}
