import * as esbuild from 'esbuild';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
const source=f=>read(f,'utf8');
const names={sound:'volume-2',silent:'volume-x',full:'maximize',shrink:'minimize',settings:'settings',flag:'flag',garage:'car-front',guide:'book-open',right:'chevron-right',left:'chevron-left',back:'arrow-left',arrow:'chevrons-right',trophy:'trophy',clock:'timer',play:'play',pause:'pause',next:'skip-forward',check:'check',lightning:'zap',replay:'rotate-ccw',photo:'camera',turn:'corner-up-right',close:'x',home:'house',wheel:'gauge',medal:'medal',route:'route',music:'music',controller:'gamepad-2',switch:'switch-camera',park:'circle-parking',compass:'compass',map:'map',pin:'map-pin',navigate:'navigation',focus:'focus',aperture:'aperture',locate:'locate-fixed',eye:'eye',hide:'eye-off',plus:'plus',minus:'minus',download:'download',reset:'refresh-ccw',mountain:'mountain',up:'chevron-up',down:'chevron-down',sun:'sun',orbit:'orbit',car:'car-front',checkin:'map-pin-check',binoculars:'binoculars'};
const marks=Object.fromEntries(Object.entries(names).map(([key,name])=>[key,source(`node_modules/lucide-static/icons/${name}.svg`).match(/<svg[^>]*>([\s\S]*?)<\/svg>/)[1].trim()]));
const streamed=await esbuild.build({entryPoints:['src/stream.js'],bundle:true,minify:true,write:false,target:'es2020',legalComments:'none'});
const trees=await esbuild.build({entryPoints:['src/tree-worker.js'],bundle:true,minify:true,write:false,target:'es2020',legalComments:'none'});
const travel=await esbuild.build({entryPoints:['src/roam/worker.js'],bundle:true,minify:true,write:false,target:'es2020',legalComments:'none'});
const postcard=Array.from({length:18},(_,n)=>'data:image/webp;base64,'+read('art/travel/'+n+'.webp').toString('base64'));
const pkg=await esbuild.build({entryPoints:['src/main.js'],bundle:true,minify:true,write:false,format:'iife',target:'es2020',legalComments:'none',define:{__TREES__:JSON.stringify(trees.outputFiles[0].text),__POSTCARDS__:JSON.stringify(postcard),__ROAM__:JSON.stringify(travel.outputFiles[0].text),__STREAM__:JSON.stringify(streamed.outputFiles[0].text),__ICONS__:JSON.stringify(marks),__QA__:process.argv.includes('--qa')?'true':'false'}});
let script=pkg.outputFiles[0].text;for(let i=0;i<3;i++)script=script.replaceAll(`__SKY${i}__`,JSON.stringify('data:image/webp;base64,'+read(`art/sky${i}.webp`).toString('base64')));
for(let i=0;i<3;i++)script=script.replaceAll(`__THUMB${i}__`,JSON.stringify('data:image/webp;base64,'+read(`art/route${i}.webp`).toString('base64')));
for(let i=0;i<3;i++)script=script.replaceAll(`__TOUR${i}__`,JSON.stringify('data:image/webp;base64,'+read(`art/tour${i}.webp`).toString('base64')));
for(let i=0;i<2;i++)script=script.replaceAll(`__GROVE${i}__`,JSON.stringify('data:image/webp;base64,'+read(`art/grove${i}.webp`).toString('base64')));
for(const [tag,name] of [['WILD','wild'],['LAND','land']])for(let i=0;i<3;i++){
 const file='art/'+name+i+'.webp';
 const bytes=read(file);
 script=script.replaceAll('__'+tag+i+'__',JSON.stringify('data:image/webp;base64,'+bytes.toString('base64')));
}
script=script.replaceAll('__CROWNS__',JSON.stringify('data:image/webp;base64,'+read('art/crowns.webp').toString('base64')));
script=script.replaceAll('__BOTANY__',JSON.stringify('data:image/webp;base64,'+read('art/botany.webp').toString('base64')));
let html=source('src/index.html').replace('/*STYLES*/',()=>source('src/styles.css')+'\n'+source('src/roam/travel.css')+'\n'+source('src/touch.css')).replace('/*GAME*/',()=>script.replaceAll('</script','<\\/script'));html=html.replace('</html>',`<!-- Three.js \n${source('node_modules/three/LICENSE')}-->\n</html>`);
html=html.replace('</html>',`<!-- Lucide Icons\n${source('node_modules/lucide-static/LICENSE').replaceAll('---','___')}-->\n</html>`);
if (/__(?:TREES|POSTCARDS|ROAM|STREAM|CROWNS|SPRAYS|BOTANY|LAND\d|WILD\d|GROVE\d|SKY\d|THUMB\d|TOUR\d|ICONS|QA)__/.test(html)) throw new Error('Unresolved asset token');
const to=process.argv.find(v=>v.startsWith('--output='))?.slice(9)||'index.html';
write(to,html);console.log('Coast Rush • '+(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB');

