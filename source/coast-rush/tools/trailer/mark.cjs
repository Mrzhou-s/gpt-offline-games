// Draw the actual game's hand-lettered title once, at print resolution.
const {chromium} = require("playwright"), fs = require("node:fs");
(async () => {
 const {logo} = await import("../../src/icons.js");
 const br = await chromium.launch({channel:"msedge",headless:true});
 try {
  const page = await br.newPage({offline:true});
  const png = await page.evaluate(async svg => {
   const image = new Image(), panel = document.createElement("canvas");
   image.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg.replace("<svg ",'<svg width="2760" height="1368" '));
   await image.decode();
   panel.width=2760; panel.height=1368;
   panel.getContext("2d").drawImage(image,0,0);
   return panel.toDataURL().split(",")[1];
  },logo());
  fs.mkdirSync("output/trailer",{recursive:true});
  fs.writeFileSync("output/trailer/mark.png",Buffer.from(png,"base64"));
 } finally {await br.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
