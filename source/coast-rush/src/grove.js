import {rng} from './core.js';

// Store only the transform and cultivar on the sector worker. Templates are
// shared by every tile, including reflections and the second player's camera.
export function specimen(b,o,h,kind,gap=Infinity){
 const rand=rng((Math.round(o[0]*37)*7319)^(Math.round(o[2]*41)*9187));
 const angle=rand(0,Math.PI*2),shapeWidth=rand(.83,1.09),shape=Math.floor(rand(0,6));
 // Max projected crown radius per ten metres of height, including wind.
 // Keep the original trunk positions, collision records and random sequence.
 const radius=[.69,.75,.8][kind]*h;
 const wide=Math.min(shapeWidth,(gap-3.26)/radius);
 (b.trees??=[]).push(...o,h,angle,wide,kind,shape,rand(.81,1.1))
}
export function plant(b,f,w,x,h,autumn,random){
 const side=Math.sign(x),broad=h>9&&!autumn&&random()<.38;
 const radius=h*random(.45,.62)*(broad?1.18:1);
 x=side*Math.max(Math.abs(x),w+radius+1.26);
 const o=f.point(x,-.59);
 specimen(b,o,h,autumn?1:0,Math.abs(x)-w+3.26);
 // Preserve the random stream used by neighbouring road furniture.
 for(let k=0;k<5+3*(h>9?4:2);k++)random()
}
