// The canvas, cameras and touch deltas all use the same landscape coordinate space.
// A quarter-turn also works in a browser tab with system rotation disabled.
export const viewport={width:1,height:1,turned:false};
export function layout(){
 const w=Math.max(1,window.innerWidth),h=Math.max(1,window.innerHeight);
 const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
 const turned=touch&&w<h&&w<=640;
 const width=turned?h:w,height=turned?w:h;
 Object.assign(viewport,{width,height,turned});
 const html=document.documentElement;
 html.classList.toggle('turned',turned);
 html.classList.toggle('compact',height<=590&&width>=height);
 html.classList.toggle('portrait',width/height<=1.07);
 html.style.setProperty('--unit-x',width/100+'px');
 html.style.setProperty('--unit-y',height/100+'px');
}
export function localDrag(dx,dy){return viewport.turned?[dy,-dx]:[dx,dy]}

