const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname,'src','tides');
const assets = path.join(root,'assets');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
const base64 = file => fs.readFileSync(path.join(assets,file)).toString('base64');
const order = [
  'core','lantern','waters','rigging','fleet','almanac','exchange','flotsam','profile','fish','icons','sound','sea','sailor',
  'landscape','boat','river','fishing','scene','celebration','hud','mail','brinemail','inkroute','menus','journey','sailing','bathyscape','dive','school','lanterngarden','aquarium','run','rabbitparade','pageant','island','flight','music','duet',
  'headlands','mesh','mariner','safari','cruise','tiderace','prints','locks','moonport','postjunk','wake','reedskiff','folio','jadecrest','migration','spindrift','oceanview','chart','dockside','angler','orchestra','score','encore','poststage','afterglow','swallows','reprise','voyage','main'
];

const pictures = {};
for (const file of fs.readdirSync(assets).sort()) {
  if (file.endsWith('.webp')) pictures[path.basename(file,'.webp')] = base64(file);
}
const bundle = order.map(name=>read(name+'.js')).join('\n');
const music = ['ebb','sails','beacon','letter','wakefire','answer0','answer1','answer2','answer3','answer4'].map(name=>base64(name+'.mp3'));
const script = bundle
  .replace('/* PICTURES */',()=>JSON.stringify(pictures))
  .replace('/* MUSIC */',()=>JSON.stringify(music));
new Function(script);
const page = read('page.html')
  .replace('/* HARBOR LICENSE */',()=>read('assets/OFL-NotoSansSC.txt'))
  .replace('/* HARBOR */',()=>base64('Harbor.woff2'))
  .replace('/* LICENSE */',()=>read('assets/OFL-MaShanZheng.txt'))
  .replace('/* TYPEFACE */',()=>base64('MaShanZheng.ttf'))
  .replace('/* STYLES */',()=>read('style.css')+'\n'+read('voyage.css'))
  .replace('/* GAME */',()=>script);
// Keep the original standalone game intact and append the collection terms.
const license = fs.readFileSync(path.join(__dirname,'LICENSE'),'utf8');
if (license.includes('-->')) throw new Error('Invalid license comment');
const html = page + '\n<!-- 归潮航记 · Tides of Homecoming v1.0.0\n'
  + '来源 https://github.com/Mrzhou-s/gpt-offline-games\n'
  + '第三方字体与音源分别沿用上文 OFL 1.1 和 CC0 1.0。\n'
  + license + '\n-->\n';
const destination = process.argv.includes('--preview')
  ? path.join(__dirname,'output','playwright','tides','voyage.html')
  : path.join(__dirname,'index.html');
fs.mkdirSync(path.dirname(destination),{recursive:true});
fs.writeFileSync(destination+'.part',html);
fs.renameSync(destination+'.part',destination);
console.log(path.basename(destination), Buffer.byteLength(html), 'bytes', Object.keys(pictures).length,'pictures');
