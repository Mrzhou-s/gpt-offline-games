import {add,cos,sin,rng,tint,mix} from './core.js';
import {flora,scrub,vergePebble} from './grass.js';

// The same section function at either end of a sector keeps the whole cliff continuous.
export function shoreSection(r,t){
  const p=r.frame(t).point;
  const nearPier=r.spans.reduce((m,[a,z])=>Math.min(m,Math.abs(t-a),Math.abs(t-z)),Infinity);
  const footing=Math.max(0,1-nearPier/29);
  const jut=(2.4*sin(t*.073)+1.44*cos(t*.286)+.52*sin(t*1.75))*(1-footing)+3.82*footing;
  const shelf=.32*sin(t*.41)+.18*cos(t*.19);
  const water=(x,h)=>{const a=p(r.w+x);a[1]=-14+h;return a};
  // The first ledges are deliberately uneven. They keep the cliff from reading
  // as a repeated staircase while preserving the established eight rock bands.
  return [p(r.w+.71,.09),p(r.w+3.4,-.77),p(r.w+4.31+jut*.394+shelf,-2.3),
   p(r.w+6.72+jut+shelf,-6.6),water(7.9+jut+shelf,5.83+1.6*sin(t*.13)+.44*cos(t*.23)),
   water(11+jut+shelf,1.37+.2*sin(t*.31)),water(12.36+jut+shelf,.06),
   water(13.8+jut+shelf+.45*sin(t*.32),.046),water(18.66+jut+shelf+.93*cos(t*.139),.006)]
}
export function bluff(b,r,d){
 const a=shoreSection(r,d),c=shoreSection(r,d+4);
 const layers=[0x487341,0x788653,0xb8a18a,0x817b71,0x575852,0xc4ad8e,0xd8fff3,0x3fbdba];
 for(let j=0;j<layers.length;j++){
  const uv=[[d*.17,j],[d*.17,j+1],[(d+4)*.17,j+1],[(d+4)*.17,j]];
  b.face(a[j],a[j+1],c[j+1],c[j],layers[j],j<6?18:19,uv);
   // Broken sediment seams catch a narrow highlight on the upper faces and a
   // cool occlusion under the lower lip. The offsets avoid coplanar fighting.
   if(j>0&&j<5){
    const t=.31+.11*sin(d*.17+j*1.7),u=.43+.09*cos((d+4)*.13-j);
    const aa=add(mix(a[j],a[j+1],t),[0,.022,0]),ab=add(mix(a[j],a[j+1],Math.min(.96,t+.045)),[0,.022,0]);
    const cb=add(mix(c[j],c[j+1],Math.min(.96,u+.045)),[0,.022,0]),ca=add(mix(c[j],c[j+1],u),[0,.022,0]);
    b.face(aa,ab,cb,ca,tint(layers[j],j===2?.62:.8),18,[[d*.17,.1],[d*.17,.17],[(d+4)*.17,.17],[(d+4)*.17,.1]]);
   }
 }
 // A dark, broken wet line sits just above the first wash layer. The thin
 // strip follows the actual shore points, so it remains attached on banks
 // with a changing road frame instead of reading as a straight decal.
 const wash=(p,i,t)=>add(mix(p[i],p[i+1],t),[0,.036,0]);
 const wetA=wash(a,5,.13),wetB=wash(a,5,.34),wetC=wash(c,5,.34),wetD=wash(c,5,.13);
 b.face(wetA,wetB,wetC,wetD,0x294d4c,19,[[d*.17,.1],[d*.17,.18],[(d+4)*.17,.18],[(d+4)*.17,.1]]);
 // Small separated foam tongues break the regular four-metre shoreline
 // panels while keeping the number of added faces constant per segment.
 const reach=t=>.79+.108*sin(t*.73)+.035*cos(t*.21);
 const foamA=wash(a,5,reach(d)-.12),foamB=wash(a,5,reach(d)),foamC=wash(c,5,reach(d+4)),foamD=wash(c,5,reach(d+4)-.12);
 b.face(foamA,foamB,foamC,foamD,tint(0xf5fff0,.78+.16*sin(d*.23)),19,[[d*.17,.34],[d*.17,.42],[(d+4)*.17,.42],[(d+4)*.17,.34]]);
 // Two shorter tongues and a translucent-looking turquoise line make the
 // waterline read as a living tide instead of one repeated white stripe.
 const tongue=(j,sa,sb,col)=>{
  const aa=wash(a,j,sa),ab=wash(a,j,sb),cb=wash(c,j,sb+.025*sin(d*.17)),ca=wash(c,j,sa+.025*sin((d+4)*.17));
  b.face(aa,ab,cb,ca,col,19,[[d*.17,.43],[d*.17,.49],[(d+4)*.17,.49],[(d+4)*.17,.43]])
 };
 tongue(5,.57,.66,tint(0xe6fff5,.54+.14*sin(d*.27)));
 tongue(6,.24,.37,tint(0xbde8dd,.32+.1*cos(d*.19)));
 const pool=add(mix(a[6],a[7],.44),[0,.032,0]),poolB=add(mix(c[6],c[7],.55),[0,.032,0]);
 b.face(pool,add(pool,[.42,.005,.18]),add(poolB,[.42,.005,.18]),poolB,0x83c8bd,19,[[d*.17,.52],[d*.17,.58],[(d+4)*.17,.58],[(d+4)*.17,.52]]);
}
export function vergeGarden(b,r,lo,hi){
 const rand=rng(192+lo),autumn=r.index===1;
 for(let d=lo;d<hi;d+=4){
  if(r.isBridge(d+2)||r.isTube(d+2))continue;
  const f=r.frame(d),p=f.point;
  const village=!autumn&&(d+160)%1170<356;
  if(village){
   const edge=(t,y,x=3.18)=>r.xyz(t,-r.w-x,y);
   b.face(edge(d,-.56),edge(d,2.46),edge(d+4,2.46),edge(d+4,-.56),0xc6b7a0,18);
   b.face(edge(d,2.49,3.02),edge(d,2.49,6),edge(d+4,2.49,6),edge(d+4,2.49,3.02),0x6e8841);
   b.face(edge(d,2.26,3.02),edge(d,2.54,3.02),edge(d+4,2.54,3.02),edge(d+4,2.26,3.02),0xfcf4dd);
  }
  // A continuous wall in town and irregular low shrubs beyond it.
  if(d%8===0&&rand()>.12){
   const off=rand(3.7,5.4),x=-r.w-off;
   const z=village?rand(.58,2.36):rand(-1.33,2.21);
   const base=p(x,village?2.46:.09-(off-.71)*.05,z);
   scrub(b,base,rand(.70,1.38),rand(.56,1.31),rand,autumn)
  }
  if(d%16===0){
   const z=rand(-1.4,1.74),root=p(-r.w-2.69,-.07,z);
   flora(b,root,f.f,rand(.68,1.1),autumn?5:6);
   if(rand()>.25){
    const stone=p(-r.w-rand(2.8,3.24),-.07,z+rand(.54,1.58));
    vergePebble(b,stone,rand(.18,.36),d,autumn?0x826958:0x777b70)
   }
  }
 }
}
