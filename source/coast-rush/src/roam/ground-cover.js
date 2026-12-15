import {rng,sin,cos,TAU,tex,canvas} from '../core.js';

// Packed, seamless ground cover, generated once without external assets.
// R stores blades and their contact shadows. G/B carry aggregate and chips.
export function groundCover(){
 const n=512,rand=rng(62195);
 const image=canvas(n,n,ctx=>{
  const img=ctx.createImageData(n,n),data=img.data;
  for(let i=0;i<data.length;i+=4){
   data[i]=rand(82,136);data[i+1]=rand(72,166);data[i+2]=0;data[i+3]=255
  }
  function pixel(x,y,channel,value){
   const k=4*((Math.floor(x)&511)+n*(Math.floor(y)&511))+channel;
   data[k]=value
  }
  for(let i=0;i<7980;i++){
   const x=rand(0,n),y=rand(0,n),wind=.8*sin(x*TAU/128)+.6*cos(y*TAU/256);
   for(let j=0;j<4;j++){
    const angle=wind+rand(-1.44,1.44),dx=sin(angle),dy=cos(angle),len=rand(3,17);
    const v=rand(97,208);
    for(let k=0;k<len;k++){
     const a=x+k*dx,b=y+k*dy;
     pixel(a-1,b,0,v*.56);pixel(a,b,0,v*(.67+.51*k/len))
    }
   }
  }
  for(let i=0;i<10100;i++){
   const x=rand(0,n),y=rand(0,n),r=1+rand()**5*5.7,value=rand(94,218),wide=rand(.5,1.17);
   for(let j=-Math.ceil(r);j<=r;j++)for(let k=-Math.ceil(r);k<=r;k++){
    if(k*k+j*j/wide>r*r*rand(.81,1.12))continue;
    pixel(x+k,y+j,1,value+59*(k-j)/r);
    pixel(x+k,y+j,2,rand(175,255))
   }
  }
  ctx.putImageData(img,0,0)
 });
 return tex(image,4)
}
