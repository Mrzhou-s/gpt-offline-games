// Optional rebuild of the pinned distribution. The page itself never contacts a CDN.
const fs=require('node:fs'),path=require('node:path');
const modules=path.resolve(process.argv[2]||path.join(__dirname,'node_modules'));
const dst=path.join(__dirname,'vendor');
const source=(name,file)=>fs.readFileSync(path.join(modules,name,file),'utf8');
const put=(name,data)=>fs.writeFileSync(path.join(dst,name),data);
fs.mkdirSync(dst,{recursive:true});
const versions={'three':'0.180.0','lucide-static':'0.544.0','esbuild':'0.25.10'};
for(const [name,version] of Object.entries(versions))if(JSON.parse(source(name,'package.json')).version!==version)throw Error('Check '+name+' version');
const esbuild=require(path.join(modules,'esbuild'));
// Bundlers may wrap CommonJS exports in a closure. Give both environments an explicit public name.
const universal=esbuild.buildSync({stdin:{contents:`export {Matrix4,Matrix3,Vector3,Euler,PerspectiveCamera,OrthographicCamera} from 'three';`,resolveDir:path.dirname(modules)},bundle:true,write:false,globalName:'LunarGeometry',format:'iife',target:'es2021',minify:true,legalComments:'none',nodePaths:[modules]}).outputFiles[0].text;
put('geometry.js',universal+`\nif(typeof module!=='undefined'&&module.exports)module.exports=LunarGeometry;else globalThis.LunarGeometry=LunarGeometry;\n`);
const names={down:'chevron-down',book:'book-open',full:'maximize',small:'minimize',muted:'volume-x',volume:'volume-2',pair:'columns-2',angle:'triangle-right',alt:'arrow-down-to-line',v:'arrow-down',x:'arrow-right',auto:'scan-line',joy:'gamepad-2',back:'rotate-ccw',rewind:'rewind',play:'play',pause:'pause',bolt:'zap',close:'x',check:'check',moon:'mountain',radar:'radar',box:'activity',lab:'flask-conical',cam:'video',map:'layers',cockpit:'panel-top',save:'download',open:'folder-open',eye:'eye',skip:'skip-forward',route:'route',pilot:'joystick',more:'ellipsis',compare:'split',exit:'log-out',stepback:'step-back',stepforward:'step-forward',guard:'shield-check',plus:'plus',minus:'minus',picture:'camera'};
const icons=Object.entries(names).map(([id,name])=>{
  const svg=source('lucide-static','icons/'+name+'.svg');
  const body=svg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/)[1];
  return `<symbol id="i-${id}" viewBox="0 0 24 24">${body.trim()}</symbol>`;
}).join('\n');
put('icons.svg',`<svg xmlns="http://www.w3.org/2000/svg"><defs>${icons}</defs></svg>`);
put('LICENSES.txt',['three','lucide-static'].map(name=>name+' '+versions[name]+'\n'+source(name,'LICENSE')).join('\n\n'));
console.log('Local geometry and icons built.',universal.length,icons.length);
