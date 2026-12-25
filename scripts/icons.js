// Draws the app icons: node scripts/icons.js (needs playwright)
const {chromium}=require('playwright');
const svg=(n,pad)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${n}" height="${n}" viewBox="0 0 100 100"><rect width="100" height="100" rx="${pad?0:22}" fill="#08202b"/><g fill="none" stroke="#a8e6cf" stroke-width="3" transform="translate(50 50) scale(${pad?.8:1}) translate(-50 -50)"><circle cx="50" cy="50" r="33" fill="#1f7a6d"/><ellipse cx="50" cy="50" rx="15" ry="33"/><path d="M17 50H83M22 32H78M22 68H78"/><path d="M50 9V91" stroke="#ff8a5b" stroke-width="5" stroke-linecap="round"/></g></svg>`;
(async()=>{const b=await chromium.launch(),p=await b.newPage();
for(const [f,n,pad] of [['icon-192',192,0],['icon-512',512,0],['icon-maskable',512,1]]){await p.setViewportSize({width:n,height:n});await p.setContent('<body style="margin:0">'+svg(n,pad));await p.screenshot({path:`public/${f}.png`,omitBackground:true})}
await b.close()})();
