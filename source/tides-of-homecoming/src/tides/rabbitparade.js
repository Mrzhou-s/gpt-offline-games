function rabbitParade(c,t,dark){
c.save();
var T=6.2832,S=Math.sin,C=Math.cos,D=dark,i,k,u,x,y,q,e;
var ink=D?[18,16,50]:[96,70,104],gd=D?[255,218,150]:[226,174,102],wl=D?[255,208,132]:[255,230,176],ga=D?.5:.2;
var fur=D?'#f6f2fc':'#fffaf3',fu2=D?'#a9a3d8':'#ecd7dc';
var LC=[[240,126,110],[250,186,108],[142,200,172],[186,162,216],[252,222,140],[238,152,172],[136,192,216]];
function R(a,l){return 'rgba('+a[0]+','+a[1]+','+a[2]+','+l+')'}
function E(x,y,a,b,r,f,s,w){c.beginPath();c.ellipse(x,y,a,b,r||0,0,T);if(f){c.fillStyle=f;c.fill()}if(s){c.lineWidth=w||1.2;c.strokeStyle=s;c.stroke()}}
function L(x0,y0,x1,y1,a,b){var g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function G(x,y,r,o,l,sy){c.save();c.translate(x,y);c.scale(1,sy||1);var g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,R(o,l));g.addColorStop(1,R(o,0));c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,T);c.fill();c.restore()}
function H(){c.beginPath();c.moveTo(-96,-54);c.quadraticCurveTo(-8,-18,106,-76);c.bezierCurveTo(100,-20,40,0,-2,0);c.bezierCurveTo(-50,0,-90,-20,-96,-54);c.closePath()}
function P(u){return [-34-150*u,-176+40*u+S(t*1.5-u*4)*(3+9*u)]}
function Q(i){var p=P(.1+.14*i),r=11-i*.9;return [p[0]+S(t*1.7+i*1.1)*2,p[1]+13+r,r,p[0],p[1]]}
function W(y,a,s,o,l,d){c.beginPath();c.moveTo(-188,y);for(var x=-180;x<=188;x+=8)c.lineTo(x,y+S(x*.05+t*s+o)*a);c.strokeStyle=D?'rgba(196,212,255,'+l+')':'rgba(255,255,255,'+l+')';c.lineWidth=1.6;c.setLineDash(d);c.lineDashOffset=-t*6*s;c.stroke();c.setLineDash([])}
function A(bx,by,l,a,w){var cx=bx+S(a)*l,cy=by-C(a)*l;E(cx,cy,w,l+1,a,fur,R(ink,.55),1);E(cx,cy,w*.45,l*.75,a,'#f6b4bf');return [bx+S(a)*l*2,by-C(a)*l*2]}
var b=S(t*1.3)*2.2,pit=S(t*1.3-.7)*.014,br=S(t*2.1)*.9,lt=1+.05*S(t*7)+.04*S(t*11.3);
c.save();c.translate(S(t*1.1)*1.5,1);c.scale(1,-.3);H();c.fillStyle=L(0,-76,0,0,R(D?[140,120,190]:[250,200,172],.34),R(D?[60,50,120]:[236,150,130],.1));c.fill();c.restore();
for(i=0;i<7;i++){q=Q(i);G(q[0]*.92+S(t*2+i)*2,4-q[1]*.1,9+q[2]*.7,LC[i],D?.4:.22,.45)}
G(86,15,24,wl,ga*.9*lt,.5);
W(6,1.2,1.2,0,.3,[26,12]);W(13,1.6,1,2,.26,[14,18]);W(21,1.8,.8,4,.2,[30,16]);W(27,1,.7,1,.14,[40,20]);
c.beginPath();c.moveTo(-92,-22+b);for(i=0;i<5;i++)c.lineTo(-112-i*17,3+S(t*1.6+i*1.3)*1.2);c.strokeStyle=R(gd,.7);c.lineWidth=1;c.stroke();
for(i=0;i<5;i++){x=-112-i*17;y=5+S(t*1.6+i*1.3)*1.2;G(x,y-6,16,wl,ga*.9);E(x,y+2,11,2.2,0,0,'rgba(255,255,255,.3)',1);E(x,y-1,7.5,3.4,0,D?'#f2a6c0':'#f6a8b8',R(ink,.5),.8);E(x,y-6,2,3.6,0,'#fff0b8')}
c.save();c.translate(0,b-20);c.rotate(pit);c.translate(0,20);
G(-34,-201,16,wl,ga*1.2);
c.beginPath();c.moveTo(-38,-30);c.lineTo(-34,-196);c.strokeStyle=R(gd,1);c.lineWidth=3.6;c.lineCap='round';c.stroke();
c.beginPath();for(k=0;k<3;k++){y=-80-k*45;x=-38+(-30-y)/166*4;c.moveTo(x-2,y);c.lineTo(x+2,y)}c.strokeStyle=R(ink,.55);c.lineWidth=1.4;c.stroke();
E(-34,-201,4.8,4.8,0,'#fff0c0',R(gd,1),1);
c.beginPath();c.moveTo(-34,-194);for(k=1;k<=8;k++){u=k/8;c.lineTo(-34-u*66,-194+u*5+S(t*3.2-u*4.5)*(1+5*u))}for(k=8;k>=0;k--){u=k/8;c.lineTo(-34-u*66,-185+u*(-4+5*0)+S(t*3.2-u*4.5)*(1+5*u)+u*9*.3)}c.fillStyle='#ee8878';c.fill();
c.beginPath();q=P(0);c.moveTo(q[0],q[1]);for(k=1;k<=16;k++){q=P(k/16);c.lineTo(q[0],q[1])}for(i=0;i<7;i++){q=Q(i);c.moveTo(q[3],q[4]);c.lineTo(q[0],q[1]-q[2]*1.2)}c.strokeStyle=R(gd,.9);c.lineWidth=1.1;c.stroke();
for(i=0;i<7;i++){q=Q(i);x=q[0];y=q[1];u=q[2];G(x,y,u*3,LC[i],ga*.9*lt);E(x,y,u*.85,u*1.1,0,R(LC[i],.95),R(ink,.5),.8);E(x-u*.25,y-u*.3,u*.3,u*.45,0,R([255,255,240],D?.45:.55));E(x,y-u*1.1,u*.45,1.6,0,R(gd,1));c.beginPath();c.moveTo(x,y+u*1.1);c.lineTo(x+S(t*2+i)*1.5,y+u*1.1+7);c.strokeStyle=R(gd,1);c.lineWidth=1.2;c.stroke()}
E(-68,-49,10,6.6,0,'#d6a068',R(ink,.5),1);E(-56,-47,9,6,0,'#e0b078',R(ink,.5),1);E(-62,-56,8,5.5,0,'#ecc088',R(ink,.5),1);
var hx=30,hy=-100+br,bl=(t%4.3)<.13?.12:1;
E(1,-54,9,8,0,fur,R(ink,.5),1);
E(26,-60+br*.4,24,27,0,L(10,-90,44,-34,fur,fu2),R(ink,.55),1.2);
A(hx-9,hy-13,24,-.4+S(t*1.3-.4)*.07,6.5);
e=A(hx+5,hy-16,17,-.02+S(t*1.3-.9)*.08,7);A(e[0],e[1],15,-.5+S(t*1.3-1.4)*.12,6);
E(hx,hy,23,19,0,L(hx-20,hy-18,hx+20,hy+18,fur,fu2),R(ink,.55),1.2);
E(hx+1,hy-17,3,3,0,R(gd,1));
E(hx+5,hy-1,2.7,3.6*bl,0,'#3a2842');E(hx+16,hy-2,2.6,3.5*bl,0,'#3a2842');E(hx+5.8,hy-2.4,.9,.9,0,'#fff');E(hx+16.8,hy-3.4,.9,.9,0,'#fff');
E(hx-1,hy+8,5,3,0,'rgba(255,150,160,.5)');E(hx+17,hy+8,4.5,2.8,0,'rgba(255,150,160,.5)');E(hx+22,hy+3,2.4,1.9,0,'#e88a96');
c.beginPath();c.moveTo(hx+13,hy+9);c.quadraticCurveTo(hx+17,hy+13,hx+21,hy+8);c.strokeStyle='#6a4860';c.lineWidth=1.1;c.stroke();
E(hx-3,hy+17,18,5.2,-.08,'#ea7a78',R(ink,.4),1);
c.beginPath();c.moveTo(hx-14,hy+16);for(k=1;k<=6;k++){u=k/6;c.lineTo(hx-14-u*38,hy+16+u*9+S(t*3.4-u*5)*(2+5*u))}for(k=6;k>=0;k--){u=k/6;c.lineTo(hx-14-u*38,hy+23-u*3+S(t*3.4-u*5)*(2+5*u))}c.fillStyle='#ee8c86';c.fill();
H();c.fillStyle=L(0,-76,0,2,D?'#7062a2':'#fbebd0',D?'#34305f':'#e9967f');c.fill();
c.save();H();c.clip();
E(-40,-32,60,14,-.25,R(D?[170,150,220]:[255,250,235],.3));E(54,-30,40,15,.3,R(D?[200,110,150]:[244,138,118],.3));E(0,-8,95,9,0,R(D?[30,26,90]:[120,150,200],.28));E(80,-58,14,20,.5,R(gd,.35));
c.beginPath();for(i=0;i<14;i++){x=-80+i*13+S(i*7.3)*5;y=-6-(i*13)%32;c.moveTo(x+1.2,y);c.arc(x,y,1.2,0,T)}c.fillStyle='rgba(255,255,255,.35)';c.fill();
c.beginPath();for(k=0;k<2;k++)for(i=0;i<9;i++){x=-84+i*20+k*10;y=-26+k*9;c.moveTo(x-9,y);c.arc(x,y,9,3.1416,T)}c.strokeStyle=R(ink,.28);c.lineWidth=1;c.stroke();
c.restore();
H();c.strokeStyle=R(ink,.65);c.lineWidth=1.6;c.stroke();
c.beginPath();c.moveTo(-96,-54);c.quadraticCurveTo(-8,-18,106,-76);c.strokeStyle=R(gd,1);c.lineWidth=3;c.stroke();
E(107,-80,5,5,0,R(gd,1),R(ink,.6),1);E(-97,-58,4.5,4.5,0,R(gd,1),R(ink,.6),1);
G(-22,-20,22,wl,ga);E(-22,-20,6.5,6.5,0,R(wl,1),R(gd,1),2);
c.beginPath();c.moveTo(40,-66);c.lineTo(57,-84);c.strokeStyle=R(ink,.6);c.lineWidth=8.4;c.stroke();c.strokeStyle=fur;c.lineWidth=6.4;c.stroke();
var lx=86+S(t*1.6)*2.2,ly=-124;
c.beginPath();c.moveTo(50,-56);c.lineTo(80,-146);c.quadraticCurveTo(83,-152,87,-148);c.strokeStyle=R(gd,1);c.lineWidth=3;c.stroke();
E(57,-84,6.5,6,0,fur,R(ink,.55),1.1);
G(lx,ly,62,wl,ga*1.1*lt);
c.beginPath();c.moveTo(87,-148);c.lineTo(lx,-139);c.strokeStyle=R(gd,1);c.lineWidth=1.2;c.stroke();
E(lx,ly,17,15.5,0,L(lx,ly-15,lx,ly+15,D?'#ffe9ae':'#ffd9a0',D?'#ffb870':'#f19a78'),R(ink,.5),1);
c.beginPath();c.ellipse(lx,ly,9,15.3,0,0,T);c.moveTo(lx,ly-15.5);c.lineTo(lx,ly+15.5);c.strokeStyle=R(ink,.35);c.lineWidth=.9;c.stroke();
E(lx,ly-15.5,7,2.6,0,R(gd,1));E(lx,ly+15.5,6,2.4,0,R(gd,1));
E(lx-1,ly+3,4.5,5.2,0,R(ink,.4));E(lx-3,ly-5,1.5,5.5,-.2,R(ink,.4));E(lx+1,ly-5.5,1.5,5.5,.25,R(ink,.4));
c.beginPath();c.moveTo(lx,ly+17.5);c.lineTo(lx+S(t*2)*2,ly+28);c.strokeStyle=R(gd,1);c.lineWidth=1.6;c.stroke();
c.restore();
E(0,2.5,98,4,0,D?'rgba(190,205,255,.25)':'rgba(255,255,255,.35)');W(2,1,1.4,0,.5,[18,10]);W(5,1.2,1.1,3,.35,[24,14]);
for(i=0;i<6;i++){u=.5+.5*S((t*.8+i*1.7)*2.3);x=-170+i*52+S(i*3.1+t*.5)*8;y=-150+(i*47)%90+S(t*.7+i)*5;E(x,y,1+u*1.6,1+u*1.6,0,'rgba(255,248,214,'+(u*.8)+')')}
c.restore();
}
