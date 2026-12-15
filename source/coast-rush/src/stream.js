import {makeRoute} from './route.js';
import {sectorFactory} from './sector.js';
let build;
self.onmessage=({data})=>{
 if(data.index!==undefined){build=sectorFactory(makeRoute(data.index,data.book));return}
 const pieces=build(data.n);
 self.postMessage({n:data.n,pieces},pieces.flat().filter(Boolean).map(a=>a.buffer));
};
