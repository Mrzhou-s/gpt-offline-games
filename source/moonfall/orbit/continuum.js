// East, up, south at the unrounded orbital point. Local units are metres.
function surveyFrame(geo){
 const normal=Luna.normal(geo.lat,geo.lon),east=norm([Math.cos(geo.lon*Luna.D),0,-Math.sin(geo.lon*Luna.D)]);
 const south=cross(east,normal),radius=Luna.R*1000;
 const world=v=>add(scale(east,v[0]),add(scale(normal,v[1]),scale(south,v[2])));
 const local=v=>[dot(east,v),dot(normal,v),dot(south,v)];
 const point=(x,z)=>norm(world([x,radius,z]));
 const position=u=>{const v=local(u),k=radius/v[1];return {x:v[0]*k,z:v[2]*k}};
 return {normal,east,south,local,world,point,position};
}
function sampleRelief(img){
 const canvas=document.createElement('canvas'),w=canvas.width=img.naturalWidth,h=canvas.height=img.naturalHeight;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(img,0,0);
 const data=ctx.getImageData(0,0,w,h).data,heights=new Uint8Array(w*h);
 for(let j=0;j<heights.length;j++)heights[j]=data[j*4+3];
 canvas.width=canvas.height=1;
 return u=>{
   const x=w*(.5+Math.atan2(u[0],u[2])/TAU)-.5,y=h*(.5-Math.asin(clamp(u[1],-1,1))/Math.PI)-.5;
   const i=Math.floor(x),j=Math.floor(y),l=(i+w)%w,r=(l+1)%w;
   const row=k=>O.mix(heights[k*w+l],heights[k*w+r],x-i);
   return (O.mix(row(clamp(j,0,h-1)),row(clamp(j+1,0,h-1)),y-j)*23/255-11)*1450;
 };
}
function sampledLunarSurface(frame){
 const base=globe.elevation(frame.normal);
 const u=[0,0,0],r=Luna.R*1000;
 return (x,z)=>{
   const inv=1/Math.sqrt(x*x+r*r+z*z);
   for(let i=0;i<3;i++)u[i]=(x*frame.east[i]+r*frame.normal[i]+z*frame.south[i])*inv;
   return globe.elevation(u)-base-(x*x+z*z)/(2*r);
 };
}
