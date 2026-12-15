// Half-extents of the rendered shells after the per-car scale in car.js.
// Include the mirrors, splitter, rear diffuser and a small contact margin.
export const carFootprints=[
 [1.28,2.54],[1.29,2.30],[1.32,2.55],[1.20,2.54],[1.29,2.30],
 [1.19,2.57],[1.26,2.54],[1.29,2.32],[1.20,2.54],
];
export const footprint=id=>carFootprints[id]??carFootprints[0];
const GRID=16,CAMERA_RADIUS=.27;

function intersects(shape,x,z,rightX,rightZ,width,length){
 const dx=shape.x-x,dz=shape.z-z;
 const u=dx*rightX+dz*rightZ,v=dx*rightZ-dz*rightX;
 if(!shape.rectangle){
  const a=Math.max(0,Math.abs(u)-width),b=Math.max(0,Math.abs(v)-length);
  return a*a+b*b<shape.width*shape.width;
 }
 const {width:w,length:l,c,s}=shape;
 const across=Math.abs(rightX*c+rightZ*s),along=Math.abs(rightZ*c-rightX*s);
 return Math.abs(u)<width+w*across+l*along&&Math.abs(v)<length+w*along+l*across&&
  Math.abs(dx*c+dz*s)<w+width*across+length*along&&
  Math.abs(dx*s-dz*c)<l+width*along+length*across;
}

// Limit [entry, exit] to a slab along the camera segment.
function slab(range,origin,direction,min,max){
 if(Math.abs(direction)<1e-8)return origin>=min&&origin<=max;
 const a=(min-origin)/direction,b=(max-origin)/direction;
 range[0]=Math.max(range[0],Math.min(a,b));
 range[1]=Math.min(range[1],Math.max(a,b));
 return range[0]<=range[1];
}
function cameraEntry(shape,x,y,z,dx,dy,dz,limit){
 const range=[0,limit],{c,s}=shape,u=x-shape.x,v=z-shape.z;
 if(!slab(range,y,dy,shape.base-CAMERA_RADIUS,shape.top+CAMERA_RADIUS))return limit;
 const w=shape.width+CAMERA_RADIUS;
 if(shape.rectangle){
  const l=shape.length+CAMERA_RADIUS;
  if(!slab(range,u*c+v*s,dx*c+dz*s,-w,w)||!slab(range,u*s-v*c,dx*s-dz*c,-l,l))return limit;
 }else{
  const a=dx*dx+dz*dz,b=u*dx+v*dz,d=u*u+v*v-w*w;
  if(a>1e-8){
   const discriminant=b*b-a*d;
   if(discriminant<0)return limit;
   const root=Math.sqrt(discriminant);
   range[0]=Math.max(range[0],(-b-root)/a);
   range[1]=Math.min(range[1],(-b+root)/a);
   if(range[0]>range[1])return limit;
  }else if(d>0)return limit;
 }
 return range[0];
}

export function contacts(height){
 const buckets=new Map(),tiles=new Map();
 const cell=(x,z)=>x+','+z;
 function scan(x0,z0,x1,z1,visit){
  for(let j=Math.floor(z0/GRID);j<=Math.floor(z1/GRID);j++){
   for(let i=Math.floor(x0/GRID);i<=Math.floor(x1/GRID);i++){
    const bucket=buckets.get(cell(i,j));
    if(bucket)for(const shape of bucket)if(visit(shape))return true;
   }
  }
  return false;
 }
 return {
  add(key,solid){
   const records=[];
   for(const [x,z,width,length=0,yaw=0,base,top] of solid){
    const rectangle=length>0,c=Math.cos(yaw),s=Math.sin(yaw);
    const shape={x,z,width,length,c,s,rectangle,base,top};
    const padX=(rectangle?width*Math.abs(c)+length*Math.abs(s):width)+CAMERA_RADIUS;
    const padZ=(rectangle?width*Math.abs(s)+length*Math.abs(c):width)+CAMERA_RADIUS;
    for(let j=Math.floor((z-padZ)/GRID);j<=Math.floor((z+padZ)/GRID);j++){
     for(let i=Math.floor((x-padX)/GRID);i<=Math.floor((x+padX)/GRID);i++){
      const id=cell(i,j);
      if(!buckets.has(id))buckets.set(id,new Set());
      buckets.get(id).add(shape);
      records.push([id,shape]);
     }
    }
   }
   tiles.set(key,records);
  },
  remove(key){
   for(const [id,shape] of tiles.get(key)??[]){
    const bucket=buckets.get(id);
    bucket.delete(shape);
    if(!bucket.size)buckets.delete(id);
   }
   tiles.delete(key);
  },
  blocked(x,z,yaw=0,id=0){
   const [width,length]=footprint(id),c=Math.cos(yaw),s=Math.sin(yaw);
   const padX=width*Math.abs(c)+length*Math.abs(s),padZ=width*Math.abs(s)+length*Math.abs(c);
   return scan(x-padX,z-padZ,x+padX,z+padZ,shape=>intersects(shape,x,z,c,s,width,length));
  },
  footprints({x,z},radius){
   const found=new Set();
   scan(x-radius,z-radius,x+radius,z+radius,shape=>{found.add(shape)});
   return found
  },
  camera(x,y,z,eyeX,eyeY,eyeZ){
   const dx=eyeX-x,dy=eyeY-y,dz=eyeZ-z,visited=new Set();
   let limit=1;
   scan(Math.min(x,eyeX),Math.min(z,eyeZ),Math.max(x,eyeX),Math.max(z,eyeZ),shape=>{
    if(visited.has(shape))return false;
    visited.add(shape);
    if(shape.base===undefined)shape.base=height(shape.x,shape.z)-.25;
    if(shape.top===undefined)shape.top=shape.base+(shape.width>1?3.75:4.4);
    limit=cameraEntry(shape,x,y,z,dx,dy,dz,limit);
    return limit===0;
   });
   return limit;
  },
  clear(){tiles.clear();buckets.clear()}
 };
}
