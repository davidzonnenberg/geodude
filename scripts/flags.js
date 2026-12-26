// Draws one flag sheet per region, so the flag grid scrolls smoothly: node scripts/flags.js (needs playwright)
// Order and column count must match flagStyle() in public/app.js.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
global.window={};require('../public/data.js');
const {C,flags}=window.DATA,COLS=8,W=240,H=180;
(async()=>{const b=await chromium.launch(),p=await b.newPage();
for(const region of [...new Set(C.map(c=>c.region))]){
  const svgs=C.filter(c=>c.region===region).map(c=>flags[c.k]);
  const url=await p.evaluate(async({svgs,COLS,W,H})=>{const cv=document.createElement('canvas');cv.width=COLS*W;cv.height=Math.ceil(svgs.length/COLS)*H;const g=cv.getContext('2d');
    for(let i=0;i<svgs.length;i++){const im=new Image();im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svgs[i].replace('<svg ',`<svg width="${W}" height="${H}" `));await im.decode();g.drawImage(im,i%COLS*W,(i/COLS|0)*H,W,H)}
    return cv.toDataURL('image/webp',.88)},{svgs,COLS,W,H});
  fs.writeFileSync(path.join(__dirname,`../public/flags-${region.replace(' ','-')}.webp`),Buffer.from(url.split(',')[1],'base64'))}
await b.close()})();
