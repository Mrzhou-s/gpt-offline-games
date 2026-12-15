import {makeTile} from './land.js';
self.onmessage=({data:[i,j]})=>{
 const tile=makeTile(i,j);
 self.postMessage({i,j,...tile},tile.buffers.map(a=>a.buffer))
};
