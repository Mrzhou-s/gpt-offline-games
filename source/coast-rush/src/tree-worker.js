import {crown} from './arbor.js';
// Transfer typed arrays directly, without serialising large JSON models.
for(const [level,lod] of [0,3,4].entries())for(let shape=0;shape<18;shape++){
 const buffers=crown(shape%6,lod,Math.floor(shape/6));
 self.postMessage({key:shape+level*18,buffers},buffers.flat().map(a=>a.buffer))
}
self.postMessage(null)
