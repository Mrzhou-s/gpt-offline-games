/* Offline art pass. Run with Node and Playwright, e.g. node paint.cjs whale port */
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

(async function render() {
  const browser = await chromium.launch({channel:'msedge',headless:true});
  try {
    const page = await browser.newPage();
    page.on('console',msg => console.log(msg.text()));
    page.on('pageerror',e => console.error(e));
    await page.addScriptTag({path:path.join(__dirname, 'atelier.js')});
    for (const file of process.argv.slice(2)) {
      const results = await page.evaluate(fs.readFileSync(path.join(__dirname,file+'.art.js'),'utf8'));
      for(const [name,url] of Object.entries(results)) {
        const data = Buffer.from(url.split(',')[1],'base64');
        fs.writeFileSync(path.join(__dirname,'assets',name+'.webp'),data);
        console.log(name, data.byteLength);
      }
    }
  } finally {
    await browser.close();
  }
})().catch(err=>{console.error(err);process.exitCode=1;});
