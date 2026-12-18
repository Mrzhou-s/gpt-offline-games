function drawRod(c,x,y,reach,rise,bend,s,night=false) {
  c.save();
  c.translate(x,y);
  c.lineCap='round';c.lineJoin='round';
  const ink=night?'#100f20':'#281c34',metal=night?'#ffcf73':'#ffb64c';
  const angle=Math.atan2(-rise,reach*.55)-.2;
  const p1=reach*.53,p2=-rise*1.18-bend;
  const tipX=reach-.21*bend,tipY=-rise+bend*.37;
  c.save();c.rotate(angle);
  curve(c,[-36*s,0,81*s,0],ink,11*s);
  curve(c,[-32*s,0,68*s,0],night?'#b06a43':'#903e2e',6.7*s);
  for(const at of [-32,-22,7,12,52,65])curve(c,[at*s,-4*s,at*s,4*s],metal,2.6*s);
  if(!night) {
    oval(c,-18*s,14*s,12*s,12*s,ink,metal,2*s);
    oval(c,-18*s,14*s,6*s,6*s,'#458982',ink,2*s);
    curve(c,[-19*s,14*s,-9*s,28*s],ink,3*s);
    oval(c,-8*s,28*s,3.7*s,4*s,metal);
  }
  c.restore();
  c.beginPath();c.moveTo(0,0);
  c.quadraticCurveTo(p1,p2,tipX,tipY);c.quadraticCurveTo(p1,p2+4*s,1.5*s,8*s);
  c.lineWidth=2.5*s;c.strokeStyle=ink;c.stroke();c.fillStyle=night?'#88583d':'#9a4732';c.fill();
  curve(c,[0,0,p1,p2,tipX,tipY],metal,max(.92,1.6*s));
  for(const t of [.22,.46,.674,.83,1]){
    const u=2*(1-t)*t*p1+t*t*tipX,v=2*(1-t)*t*p2+t*t*tipY;
    oval(c,u,v+2*s,(5.7-2*t)*s,(6-2*t)*s,ink);
    oval(c,u,v+2*s,2.4*s,3*s,metal);
  }
  c.restore();
  return [x+tipX,y+tipY];
}

function catEye(c,x,y,width,blink,look,win) {
  c.save();c.translate(x,y);
  const ink='#291e2e';
  if(blink<.24 || win) {
    curve(c,[-width,1,0,win?-14:7,width,1],ink,4);c.restore();return;
  }
  c.scale(1,blink);
  oval(c,0,0,width,15,'#fff2b9',ink,3.6);
  const pupil=width*.27+look;
  oval(c,pupil,1,width*.77,14,ink);
  oval(c,pupil+2,6,width*.52,7.6,'#a14d28');
  oval(c,pupil,-1,width*.53,10,'#1a1426');
  oval(c,pupil+width*.29,-6,3.5,4.3,'#ffffff');
  oval(c,pupil-width*.35,3,1.85,1.85,'#ffedaf');
  c.restore();
}

function drawGinger(c,x,y,scale,t,s,wind=1,coat=pictures.sailor) {
  c.save();c.translate(x,y);c.scale(scale,scale);
  oval(c,-34,-1,120,16,'#250a2bc7');
  const tail=sin(t*1.35)*19;
  const tailPath=`M-27 -12 C-102 20 -150 24 -174 -3 Q-214 -52 ${-191+tail} ${-81-tail*.37}`;
  stroke(c,tailPath,'#381d35',38);
  stroke(c,tailPath,linear(c,-167,-4,-165,-76,'#d75b26','#ffa638','#fff3ac'),30);
  c.save();c.setLineDash([9,27]);c.lineCap='butt';c.lineDashOffset=1;
  stroke(c,tailPath,'#84303a91',28);c.restore();
  oval(c,-191+tail,-81-tail*.37,15,15,'#fff1bc');
  const angle=sin(t*1.44)*.011-s.power*.09;
  c.rotate(angle);
  const f=sin(t*3.1*wind)*12;
  const flutter=sin(t*3.1*wind+1.5)*7;
  const scarf=`M-45 -123 C-98 -171 -118 ${-108+f} -174 ${-139+flutter} Q-210 ${-156+flutter} -233 ${-138+f} L-206 ${-128+f} L-222 ${-107+f} C-163 ${-134+flutter} -139 ${-71+f} -88 -111 L-57 -98Z`;
  stroke(c,scarf,'#4a1d32',3.4,linear(c,-204,-142,-82,-95,'#ffb445','#fa5328','#ec2c20','#9e1832'));
  curve(c,[-185,-125+flutter,-127,-95+f,-106,-129,-60,-111],'#ffb444',5);
  c.drawImage(coat,-122,-173,264,222);
  c.save();
  c.translate(4,-117);c.rotate(sin(t*.98)*.028+s.power*.08);
  c.translate(-4,117+sin(t*2.3)*1.62);
  c.drawImage(pictures.ginger,-124,-303,254,222);
  const blink=clamp(abs((t%4.21)-2.73)*9);
  const look=1.7*sin(t*1.41);
  catEye(c,28,-167,12,blink,look,s.stage==='win');
  catEye(c,77,-170,7.8,blink,look*.29,s.stage==='win');
  c.restore();
  const palmX=79*cos(angle)+72*sin(angle);
  const palmY=79*sin(angle)-72*cos(angle);
  c.restore();
  return [palmX,palmY];
}

function makeSailor(W,H,zone) {
  const portrait=W/H<1;
  const px=clamp(W*.000388,H*.00071,W*.00105);
  const py=max(H*.000714,px*.91);
  const scale=min(H*.00079,W*.00119);
  const x=(portrait?.259:.297)*W,y=H*(portrait?.705:.735);
  const pierX=x-789*px,pierY=y-296*py;
  const wind=zone===1?1.47:1;
  const plank=surface(1080*px,737*py);
  const pc=plank.getContext('2d');
  if(zone===2)pc.filter='hue-rotate(-38deg) saturate(.79) brightness(.86)';
  pc.drawImage(pictures.pier,0,0,plank.width,plank.height);
  const coat=surface(264*scale*1.5,222*scale*1.5);
  coat.getContext('2d').drawImage(pictures.sailor,0,0,coat.width,coat.height);
  return function drawSailor(c,t,s) {
    c.save();
    c.drawImage(plank,pierX,pierY);
    const flame=.55+.07*sin(t*7.7)+.06*sin(t*13);
    glow(c,pierX+375*px,pierY+241*py,211*px,'#ff8c2c',flame);
    const [palmX,palmY]=drawGinger(c,x,y,scale,t,s,wind,coat);
    const rise=min(W*.213,H*.236)+sin(t*1.53)*scale*6+s.lift*min(W,H)*.076;
    const reach=min(W*.216,H*.431);
    const tip=drawRod(c,x+scale*palmX,y+scale*palmY,reach,rise,s.power*H*.109,scale);
    c.restore();
    return tip;
  };
}
