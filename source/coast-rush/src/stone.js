import {add,mix,tint,rng,cos,sin,TAU} from './core.js';
import {scrub} from './grass.js';
function ledge(b,f,x,y,z,w,height,length,random,autumn){
 let prev;
 const rows=[];
 const radii=Array.from({length:9},()=>random(.88,1.08));
 for(const [rad,h,light] of [[.84,-.34,.62],[1,.16,.68],[.86,.6,.85],[.825,.67,.98],[.67,.96,1.07],[.45,1,1.1],[0,1.01,1]]){
  const row=radii.map((v,j)=>{
   const a=TAU*j/9+.43;
   return f.point(x+v*rad*cos(a)*w,y+(h+.076*sin(j*2.4+x)*rad)*height,z+v*rad*sin(a)*length)
  });
  rows.push(row);
  if(prev)for(let j=0;j<9;j++){
   let k=(j+1)%9;
   const color=h>.97?(autumn?0x903127:0x627338):(autumn?0x924736:0x9e9480);
   const strata=.91+.09*sin(j*2.7+x*.31+h*1.8);
   b.face(prev[j],prev[k],row[k],row[j],tint(color,light*strata*random(.86,1.08)),18)
  }
  prev=row
 }
 // A few recessed vertical seams break the uniform rock bands and catch the
 // cool or warm local light as the camera moves past the escarpment.
 for(let i of [1,3,4]){
  const j=((i*3+Math.floor(x))%9+9)%9,a=mix(rows[i][j],rows[i+1][j],.23),c=mix(rows[i+1][j],rows[i+2][j],.71);
  b.rod(add(a,[0,.018,.032]),add(c,[0,.018,.032]),.036,autumn?0x5d2b2a:0x59605e,0,4,.018);
 }
}
function brush(b,f,x,y,z,size,rand,autumn){
 const scatter=rng(rand()*89121);
 // Keep the enclosing rock generator's existing random sequence.
 for(let i=0;i<3;i++)rand();
 const base=f.point(x,y,z);
 scrub(b,base,size*.29,size*.25,scatter,autumn,true);
 if(size>7.3)scrub(b,f.point(x+size*.19,y-.42,z+.33),size*.19,size*.15,scatter,autumn,true)
}
export function escarpment(b,r,t,dir,tunnel){
 if(r.index===2)return;
 const rand=rng(t*6127+24),f=r.frame(t),dusk=r.index===1;
 for(let k of tunnel?[-1,1]:[-1]){
  for(let i=0;i<8;i++){
   let w=rand(3.5,6.45),x=k*(r.w+3.22+w+i*3.86);
   const h=(tunnel?14:7)+rand(1.1,6.2)+sin(i*1.63)*3.41;
   const base=rand(-5,-3);
   const z=dir*rand(2.4,6.2);
   ledge(b,f,x,base,z,w,h,rand(5.4,8.87),rand,dusk);
   brush(b,f,x,base+h-.23,z,rand(6.6,9.3),rand,dusk);
   if(i%2===0){
    const height=rand(6.2,10.9);
    ledge(b,f,x,-5.53,dir*10.3,w*.86,height,5.82,rand,dusk);
    brush(b,f,x,height-5.86,dir*9.3,rand(4.6,7.9),rand,dusk)
   }
  }
 }
 if(!tunnel)return;
 for(let i=-5;i<=5;i++){
  const x=3.94*i,h=rand(3.4,8.56),z=dir*rand(1.2,3.7);
  ledge(b,f,x,13.15,z,rand(2.51,4.56),h,3.94,rand,dusk);
  brush(b,f,x,h+12.92,z,rand(5,9),rand,dusk)
 }
}
