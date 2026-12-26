const {C,flags,topo}=window.DATA, $=id=>document.getElementById(id);
const store={get(k,d){try{return JSON.parse(localStorage.getItem('geodude.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('geodude.'+k,JSON.stringify(v))}catch{}}};
let mastery=store.get('m',{}), S=Object.assign({region:'Europe',ask:'Name',ans:'Tap map',theme:'vivid',sink:true,runMap:true,runMark:true,runWorld:false,auto:false,borders:true,len:10},store.get('s',{}));
if(![10,20,'All'].includes(S.len))S.len='All';
const REG={Europe:[-24,35,45,71],Africa:[-18,-35,52,37],Asia:[35,-10,145,55],'North America':[-135,8,-55,62],'South America':[-82,-55,-34,13],Oceania:[112,-47,190,2],World:[-169,-56,191,78]};
const features=topojson.feature(topo,topo.objects.countries).features;
const byN=Object.fromEntries(C.map(c=>[c.n3,c])), by3=Object.fromEntries(C.map(c=>[c.a3,c]));
const flagURL=c=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(flags[c.k]);
const inRegion=()=>C.filter(c=>S.region==='World'||c.region===S.region);
const css=v=>getComputedStyle(document.body).getPropertyValue(v).trim();
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const lvl=c=>mastery[c.a3]||0, LV=['#00000000','#8a5a44','#c98b3c','#e8c34a','#3fbf6f'];

/* map engine: paths are built once per region, pan and zoom only change the canvas transform */
// the middle of a country's largest part; Kiribati keeps its capital, far from its largest island
for(const c of C){const g=features.find(f=>byN[f.id]===c)?.geometry;if(!g||c.a3==='KIR')continue;
  const parts=(g.type==='MultiPolygon'?g.coordinates:[g.coordinates]).map(q=>({type:'Polygon',coordinates:q}));c.ll=d3.geoCentroid(parts.sort((a,b)=>d3.geoArea(b)-d3.geoArea(a))[0])}
function makeMap(cv){
  const M={cv,ctx:cv.getContext('2d'),k:1,x:0,y:0,shapes:[],paint:()=>null,dots:false};
  M.build=region=>{
    const b=REG[region], proj=d3.geoNaturalEarth1().rotate([-(b[0]+b[2])/2,0]).scale(1000).translate([0,0]);
    M.proj=proj;
    M.shapes=features.map(f=>{const c=byN[f.id];const p=new Path2D();d3.geoPath(proj,p)(f);return{c,p,f}});
    M.pt={};for(const c of C){const s=M.shapes.find(s=>s.c===c);let ll=c.ll;M.pt[c.a3]={xy:proj(ll),s,small:!s||d3.geoArea(s.f)<0.0004}}
    const pts=[];for(let i=0;i<=8;i++)for(let j=0;j<=8;j++)pts.push(proj([b[0]+(b[2]-b[0])*i/8,b[1]+(b[3]-b[1])*j/8]));
    M.box=[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))];
  };
  M.size=()=>{const r=cv.getBoundingClientRect(),d=devicePixelRatio||1;M.w=r.width;M.h=r.height;cv.width=r.width*d;cv.height=r.height*d;M.d=d};
  M.view=(box,max=1e9)=>{const k=Math.min(M.w/(box[2]-box[0]),M.h/(box[3]-box[1]),max);return{k,x:M.w/2-k*(box[0]+box[2])/2,y:M.h/2-k*(box[1]+box[3])/2}};
  M.home=()=>{Object.assign(M,M.view(M.box));M.min=M.k*.8;M.draw()};
  M.fly=to=>{const from={k:M.k,x:M.x,y:M.y},t0=performance.now();const step=t=>{let u=Math.min(1,(t-t0)/380);u=1-(1-u)**3;for(const p of['k','x','y'])M[p]=from[p]+(to[p]-from[p])*u;M.draw();if(u<1)requestAnimationFrame(step)};requestAnimationFrame(step)};
  M.focus=c=>{const p=M.pt[c.a3];if(!p.s)return M.fly({k:M.min*4,x:M.w/2-p.xy[0]*M.min*4,y:M.h/2-p.xy[1]*M.min*4});
    // frame the largest part, so overseas territories do not zoom the map out
    const g=p.s.f.geometry,parts=g.type==='MultiPolygon'?g.coordinates:[g.coordinates];let best=parts[0],a=0;for(const q of parts){const x=d3.geoArea({type:'Polygon',coordinates:q});if(x>a){a=x;best=q}}
    const [[x0,y0],[x1,y1]]=d3.geoPath(M.proj).bounds({type:'Polygon',coordinates:best});const pad=Math.max(x1-x0,y1-y0)*.9+25;
    M.fly(M.view([x0-pad,y0-pad,x1+pad,y1+pad],M.min*14))};
  let pending=false;
  M.draw=()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;const g=M.ctx;g.setTransform(M.d,0,0,M.d,0,0);g.fillStyle=css('--sea');g.fillRect(0,0,M.w,M.h);
    g.translate(M.x,M.y);g.scale(M.k,M.k);g.lineJoin='round';
    const land=css('--land'),edge=css('--edge');
    for(const s of M.shapes){const col=s.c&&M.paint(s.c);g.fillStyle=col||land;g.fill(s.p);if(S.borders){g.strokeStyle=edge;g.lineWidth=.7/M.k;g.stroke(s.p)}else if(!col){g.strokeStyle=land;g.lineWidth=1/M.k;g.stroke(s.p)}}
    if(M.dots)for(const c of inRegion()){const p=M.pt[c.a3];if(!p.small)continue;g.beginPath();g.arc(p.xy[0],p.xy[1],5/M.k,0,7);g.fillStyle=M.paint(c)||land;g.fill();g.strokeStyle=edge;g.lineWidth=1.2/M.k;g.stroke()}
  })};
  M.hit=(sx,sy)=>{const wx=(sx-M.x)/M.k,wy=(sy-M.y)/M.k;let near=null,nd=16;
    for(const c of C){const p=M.pt[c.a3];if(!p.small)continue;const d=Math.hypot(p.xy[0]-wx,p.xy[1]-wy)*M.k;if(d<nd){nd=d;near=c}}
    M.ctx.setTransform(1,0,0,1,0,0);const s=M.shapes.find(s=>s.c&&M.ctx.isPointInPath(s.p,wx,wy));
    // a small country's dot is generous over sea, but over a neighbour only the dot itself counts
    if(near&&(!s||s.c===near||nd<7))return near;return s?.c};
  M.zoom=(f,cx=M.w/2,cy=M.h/2)=>{const k=Math.max(M.min,Math.min(M.min*60,M.k*f));M.x=cx-(cx-M.x)*k/M.k;M.y=cy-(cy-M.y)*k/M.k;M.k=k;M.draw()};
  const P=new Map();let moved=0;
  const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);if(!P.size)moved=0;else moved=99;P.set(e.pointerId,pos(e))};
  cv.onpointermove=e=>{if(!P.has(e.pointerId))return;const o=P.get(e.pointerId),n=pos(e);
    if(P.size===1){M.x+=n[0]-o[0];M.y+=n[1]-o[1];moved+=Math.hypot(n[0]-o[0],n[1]-o[1]);M.draw()}
    else{const q=[...P].find(([i])=>i!==e.pointerId)[1];const d0=Math.hypot(o[0]-q[0],o[1]-q[1]),d1=Math.hypot(n[0]-q[0],n[1]-q[1]);M.x+=(n[0]-o[0])/2;M.y+=(n[1]-o[1])/2;M.zoom(d1/(d0||1),(n[0]+q[0])/2,(n[1]+q[1])/2)}
    P.set(e.pointerId,n)};
  cv.onpointerup=e=>{if(P.has(e.pointerId)&&P.size===1&&moved<9&&M.tap)M.tap(M.hit(...pos(e)));P.delete(e.pointerId)};
  cv.onpointercancel=e=>P.delete(e.pointerId);
  cv.onwheel=e=>{e.preventDefault();M.zoom(e.deltaY<0?1.2:1/1.2,...pos(e))};
  return M;
}

/* typing */
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,'and').replace(/\bsaint\b/g,'st').replace(/[^a-z]/g,'').replace(/^the/,'');
function dist(a,b){let p=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){const r=[i];for(let j=1;j<=b.length;j++)r[j]=Math.min(p[j]+1,r[j-1]+1,p[j-1]+(a[i-1]!==b[j-1]));p=r}return p[b.length]}
const namesOf=c=>[c.name,...c.alias].map(norm).filter(Boolean), capsOf=c=>[...c.cap,...c.capAlias].map(norm);
function matches(input,c,field){const t=norm(input);if(!t)return false;const list=field==='cap'?capsOf(c):namesOf(c);if(list.includes(t))return true;
  if(C.some(o=>o!==c&&(field==='cap'?capsOf(o):namesOf(o)).includes(t)))return false;
  return list.some(n=>n.length>=5&&dist(t,n)<=(n.length>=9?2:1))}

/* game */
let map=makeMap($('map')), G=null, cont=null;
/* after an answer nothing moves until the player taps (or presses Enter) */
function hold(fn,ok){const t0=performance.now(),game=G;G.pause?.();
  const go=()=>{if(cont!==go||G!==game||performance.now()-t0<350)return;cont=null;G.resume?.();fn()};cont=go;map.tap=()=>go();
  if(ok&&S.auto){setTimeout(go,600);return}
  const b=document.createElement('button');b.className='on go';b.id='next';b.textContent='Continue';b.onpointerdown=e=>e.preventDefault();b.onclick=go;
  // Continue takes the place of "I don't know", so nothing on screen shifts
  $('skip')?.remove();const row=$('a').querySelector('.row')||$('a').appendChild(Object.assign(document.createElement('div'),{className:'row'}));row.append(b)}
for(const id of ['q','wrap'])$(id).addEventListener('click',e=>{if(id==='q'||(e.target.id!=='map'&&!e.target.closest('#zoom')))cont?.()});
addEventListener('keydown',e=>{if(e.key==='Enter'&&cont&&!e.repeat){e.preventDefault();cont()}});
const layout=v=>$('game').className=v;
const say=(html,ok)=>{$('fb').innerHTML=html?`<div style="border-color:var(--${ok?'ok':'no'})">${html}</div>`:''};
function open(title){if(!history.state)history.pushState(1,'');$('home').style.display='none';$('game').style.display='flex';$('title').textContent=title;$('q').innerHTML='';$('a').innerHTML='';say('');layout('');
  map.size();map.build(S.region);map.paint=()=>null;map.tap=null;map.dots=true;map.home()}
function close(){clearInterval(G?.timer);G=null;cont=null;$('game').style.display='none';$('home').style.display='';home()}
function clock(extra){let t0=Date.now(),held=0;clearInterval(G.timer);G.pause=()=>held||=Date.now();G.resume=()=>{if(held){t0+=Date.now()-held;held=0}};G.elapsed=()=>(held||Date.now())-t0;const f=()=>{const s=G.elapsed()/1000|0;$('stat').textContent=`${extra()} · ${s/60|0}:${String(s%60).padStart(2,'0')}`};G.tick=f;f();G.timer=setInterval(f,500)}
function grade(c,ok){mastery[c.a3]=Math.max(0,Math.min(4,ok?lvl(c)+1:Math.max(1,lvl(c)-1)));store.set('m',mastery)}
const prompt=(c,ask)=>ask==='Flag'?`<small>this flag</small><img src="${flagURL(c)}" alt="flag">`:ask==='Capital'?`<small>capital city</small><span class="big">${c.cap[0]||c.name}</span>`:ask==='Shape'?`<small>this shape</small>${silhouette(c)}`:`<small>country</small><span class="big">${c.name}</span>`;
function silhouette(c){const s=features.find(f=>byN[f.id]===c);if(!s)return`<span class="big">${c.name}</span>`;const g=s.geometry,parts=g.type==='MultiPolygon'?g.coordinates:[g.coordinates];
  const big=Math.max(...parts.map(q=>d3.geoArea({type:'Polygon',coordinates:q})));const f={type:'MultiPolygon',coordinates:parts.filter(q=>d3.geoArea({type:'Polygon',coordinates:q})>big*.04)};
  const pr=d3.geoMercator().rotate([-c.ll[0],0]).fitSize([300,260],f);return`<svg class="shape" viewBox="-2 -2 304 264"><path d="${d3.geoPath(pr)(f)}" fill="var(--ac)"/></svg>`}

function quiz(title,pick){
  open(title);G={queue:pick,i:0,right:0,total:pick.length,missed:new Set(),hinted:new Set()};if(pick.some(q=>q.ans==='Tap flag'))buildFlags();clock(()=>`${G.right}/${G.total}`);next();
}
function smartQueue(){return shuffle(inRegion()).sort((a,b)=>lvl(a)-lvl(b)).slice(0,S.len==='All'?20:S.len).sort(()=>Math.random()-.5).map(c=>{const l=lvl(c);
  return{c,...(l<=0?{ask:'Name',ans:'Tap map'}:l===1?{ask:'Flag',ans:'Tap map'}:l===2?{ask:'Shape',ans:'Choose'}:l===3?{ask:'Map',ans:'Type'}:{ask:'Capital',ans:'Type'})}})}
const flagTwin=(a,b)=>['MCO','IDN'].includes(a.a3)&&['MCO','IDN'].includes(b.a3);
const mapHidden=()=>!['','run'].includes($('game').className);
/* questions that do not use the map show only the question; the atlas is one tap away */
function atlasButton(c){
  const row=$('a').querySelector('.row')||$('a').appendChild(Object.assign(document.createElement('div'),{className:'row'})),b=document.createElement('button');
  const label=()=>b.textContent=mapHidden()?(G.done?'View atlas':'View atlas (hint)'):'Hide atlas';
  b.id='peek';b.onpointerdown=e=>e.preventDefault();b.onclick=()=>{
    if(!mapHidden())layout('solo');
    else{if(!G.done)G.hinted.add(c);layout('');map.size();map.home();map.focus(c)}
    label()};
  label();row.append(b);G.peekLabel=label;
}
function next(){
  if(!G)return;cont=null;say('');$('a').innerHTML='';map.tap=null;map.paint=()=>null;G.peekLabel=null;G.clearFlags?.();G.clearFlags=null;
  const item=G.queue[G.i];if(!item)return done();
  const {c,ask,ans}=item;G.done=false;
  const view=ans==='Tap flag'?'flags':ans==='Tap map'||ask==='Map'?'':'solo';
  layout(view);if(!view){map.size();map.home()}
  const skip='<button id="skip">I don\'t know</button>';
  if(ans==='Tap map'){ $('q').innerHTML=prompt(c,ask); map.tap=hit=>{if(!hit||G.done)return;answer(hit===c||(ask==='Flag'&&flagTwin(c,hit)),hit)};
    $('a').innerHTML=`<div class="row">${skip}</div>`;$('skip').onclick=()=>!G.done&&answer(false);return}
  if(ans==='Tap flag'){ $('q').innerHTML=prompt(c,ask);
    $('a').innerHTML=`<div class="row">${skip}<button id="sink"></button></div>`;const t=$('sink'),label=()=>t.textContent='Found flags: '+(S.sink?'to the bottom':'stay in place');label();
    t.onclick=()=>{S.sink=!S.sink;store.set('s',S);label();placeFound()};$('skip').onclick=()=>!G.done&&answer(false);return}
  const want=ask==='Name'?'cap':'name';
  map.paint=x=>x===c?css('--ac'):null; if(ask==='Map'){map.focus(c);$('q').innerHTML='<small>highlighted on the map</small><span class="big">Which country?</span>'}
  else $('q').innerHTML=prompt(c,ask)+(want==='cap'?'<small>what is its capital?</small>':'<small>which country?</small>');
  if(ans==='Type'){$('a').innerHTML=`<input id="in" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="${want==='cap'?'Type the capital':'Type the country'}, then Enter" enterkeyhint="go"><div class="row">${skip}</div>`;
    const i=$('in');i.focus();i.oninput=()=>{const t=norm(i.value);if(!G.done&&(want==='cap'?capsOf(c):namesOf(c).slice(0,1)).includes(t))answer(true)};
    i.onkeydown=e=>{if(e.key==='Enter'&&i.value&&!G.done){e.stopPropagation();answer(matches(i.value,c,want)||(ask==='Flag'&&C.some(o=>flagTwin(c,o)&&matches(i.value,o,want))))}};$('skip').onclick=()=>!G.done&&answer(false);if(view)atlasButton(c);return}
  const others=shuffle(C.filter(o=>o!==c&&o.region===c.region&&(want!=='cap'||o.cap.length))).sort((a,b)=>c.borders.includes(b.a3)-c.borders.includes(a.a3)).slice(0,3);
  const box=document.createElement('div');box.className='grid';for(const o of shuffle([c,...others])){const b=document.createElement('button');b.textContent=want==='cap'?o.cap[0]:o.name;if(o===c)b.dataset.right=1;b.onclick=()=>{if(G.done)return cont?.();b.style.borderColor=css(o===c?'--ok':'--no');answer(o===c,o)};box.append(b)}$('a').append(box);
  if(view)atlasButton(c);
}
function answer(ok,hit){
  G.done=true;const item=G.queue[G.i],{c}=item;
  if(!G.missed.has(c))grade(c,ok);
  if(ok){if(!G.missed.has(c)&&!G.hinted.has(c))G.right++}else if(!G.missed.has(c)){G.missed.add(c);G.queue.splice(Math.min(G.queue.length,G.i+4),0,item)}
  map.paint=x=>x===c?css('--ok'):(!ok&&x===hit)?css('--no'):null;
  let msg=ok?`✓ <b>${c.name}</b> · ${c.cap[0]||''}`:`It was <b>${c.name}</b> · ${c.cap[0]||''}`;
  if(!ok&&hit&&hit!==c){const km=Math.round(d3.geoDistance(c.ll,hit.ll)*6371/10)*10;
    if(item.ans==='Tap map')msg=`That is ${hit.name}, ${km} km off`+(c.borders.includes(hit.a3)?' (a neighbour!)':'')+`. ${c.name} is green.`;
    if(item.ans==='Tap flag')msg=`That is ${hit.name}. ${c.name} is green.`}
  if(ok&&G.hinted.has(c)&&!G.missed.has(c))msg+=' · with a hint';
  if(item.ans==='Tap flag')markFlag(c,ok,hit);
  const right=$('a').querySelector('[data-right]');if(right)right.style.borderColor=css('--ok');
  say(msg,ok);if(!mapHidden())map.focus(c);G.peekLabel?.();G.tick();G.i++;hold(item.ans==='Tap flag'&&ok?()=>{sinkFlag(c);next()}:next,ok);
}

/* flag grid: tiles are built once per round from one picture per region, and only ever moved with transforms */
const COLS=8,sheet=r=>`flags-${r.replace(' ','-')}.webp`,tile={};
function flagStyle(c){const list=C.filter(o=>o.region===c.region),i=list.indexOf(c),rows=Math.ceil(list.length/COLS);
  return`background-image:url(${sheet(c.region)});background-size:${COLS*100}% ${rows*100}%;background-position:${i%COLS/(COLS-1)*100}% ${(i/COLS|0)/(rows-1)*100}%`}
function buildFlags(){
  const list=shuffle(inRegion());$('todo').innerHTML=$('found').innerHTML='';$('foundhead').textContent='';$('flags').scrollTop=0;
  for(const c of list){const b=document.createElement('button');b.className='flag';b.dataset.a=c.a3;b.dataset.n=$('todo').children.length;b.innerHTML=`<i style="${flagStyle(c)}"></i><small></small>`;tile[c.a3]=b;$('todo').append(b)}
  $('flags').onclick=e=>{if(G.done)return cont?.();const b=e.target.closest('.flag');if(!b||b.classList.contains('got'))return;
    const c=G.queue[G.i].c,hit=by3[b.dataset.a];
    if(hit!==c&&flagTwin(c,hit)){const o=tile[c.a3];b.dataset.a=c.a3;o.dataset.a=hit.a3;tile[c.a3]=b;tile[hit.a3]=o;return answer(true,c)}
    answer(hit===c,hit)};
}
function markFlag(c,ok,hit){
  const put=(x,cls)=>{tile[x.a3].classList.add(cls);tile[x.a3].lastChild.textContent=x.name};
  put(c,'right');if(!ok&&hit)put(hit,'wrong');
  const v=$('flags').getBoundingClientRect(),r=tile[c.a3].getBoundingClientRect();if(!ok&&(r.top<v.top||r.bottom>v.bottom))tile[c.a3].scrollIntoView({block:'center',behavior:'smooth'});
  const clear=()=>{for(const x of[c,hit])if(x){const t=tile[x.a3];t.classList.remove('right','wrong');if(!t.classList.contains('got'))t.lastChild.textContent=''}};
  G.clearFlags=clear;
}
function moveTiles(change){
  const v=$('flags').getBoundingClientRect(),all=[...document.querySelectorAll('.flag')],was=new Map(all.map(t=>[t,t.getBoundingClientRect()]));change();
  const now=all.map(t=>[t,t.getBoundingClientRect()]);
  for(const [t,n] of now){const o=was.get(t),dx=o.left-n.left,dy=o.top-n.top;if((dx||dy)&&((o.bottom>v.top&&o.top<v.bottom)||(n.bottom>v.top&&n.top<v.bottom)))t.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'})}
}
function placeFound(){moveTiles(()=>{const got=[...document.querySelectorAll('.flag.got')];
  if(S.sink)$('found').append(...got);else $('todo').append(...[...document.querySelectorAll('.flag')].sort((x,y)=>x.dataset.n-y.dataset.n));$('foundhead').textContent=S.sink&&got.length?`Found ${got.length}`:''})}
function sinkFlag(c){const t=tile[c.a3];t.classList.add('got');
  if(S.sink)moveTiles(()=>{$('found').prepend(t);$('foundhead').textContent=`Found ${$('found').children.length}`})}

/* high scores: one record per region, question, answer and round length.
   First-try accuracy decides, time only breaks ties. */
let records=store.get('r',{});
const ASKS={Name:['Tap map','Tap flag','Type','Choose'],Flag:['Tap map','Type','Choose'],Capital:['Tap map','Tap flag','Type','Choose'],Shape:['Tap map','Tap flag','Type','Choose'],Map:['Type','Choose']};
// Tuvalu has no outline in the map data, so it cannot be asked by shape
const pool=(region,ask)=>C.filter(c=>(region==='World'||c.region===region)&&(ask!=='Shape'||c.a3!=='TUV'));
const setup=(o={})=>{const q={region:S.region,ask:S.ask,ans:S.ans,len:S.len,...o};if(q.len>=pool(q.region,q.ask).length)q.len='All';return q};
const keyOf=q=>[q.region,q.ask,q.ans,q.len].join('|'), record=q=>records[keyOf(q)];
const beats=(n,o)=>!o||n.right/n.total>o.right/o.total||(n.right/n.total===o.right/o.total&&n.ms<o.ms);
const time=ms=>`${ms/60000|0}:${(ms/1000%60|0).toString().padStart(2,'0')}.${ms/100%10|0}`;
const medal=r=>{const p=r.right/r.total;return p===1?'gold':p>=.9?'silver':p>=.7?'bronze':'none'};
const medalTag=r=>medal(r)==='none'?'':`<i class="medal ${medal(r)}">${medal(r)}</i> `;
const show=r=>`${medalTag(r)}${r.right}/${r.total} in ${time(r.ms)}`;
function saveRecord(){
  const q=G.setup;if(!q)return'';const old=record(q),r={right:G.right,total:G.total,ms:G.elapsed(),at:Date.now()};
  if(!beats(r,old))return`<small>${show(r)}</small><small>Your best: ${show(old)}</small>`;
  records[keyOf(q)]=r;store.set('r',records);navigator.storage?.persist?.();
  return`<small class="new">${old?'New high score!':'First score set!'}</small><small>${show(r)}</small>${old?`<small>Before: ${show(old)}</small>`:''}`;
}
function done(){layout('');map.size();const score=saveRecord();clearInterval(G.timer);$('q').innerHTML=`<span class="big">${G.right} of ${G.total} first try</span>${score}<small>${G.missed.size+G.hinted.size?'Practise next: '+[...new Set([...G.missed,...G.hinted])].map(c=>c.name).join(', '):'Flawless'}</small>`;map.home();map.paint=x=>lvl(x)?LV[lvl(x)]:null;map.draw();
  $('a').innerHTML='<div class="row"><button id="again" class="on">Another round</button></div>';$('again').onclick=G.again}

function start(mode){
  if(mode==='smart'){quiz('Smart round',smartQueue());G.again=()=>start(mode);return}
  if(mode==='custom'){const q=setup(),list=shuffle(pool(q.region,q.ask)),best=record(q);
    quiz(`${q.ask} → ${q.ans}`,(q.len==='All'?list:list.slice(0,q.len)).map(c=>({c,ask:q.ask,ans:q.ans})));
    G.setup=q;G.again=()=>start(mode);if(best)$('title').innerHTML+=`<small>best ${best.right}/${best.total} · ${time(best.ms)}</small>`;return}
  if(mode==='all')return nameAll(); if(mode==='mystery')return mystery(); if(mode==='twins')return twins(); if(mode==='route')return route();
}
function nameAll(){
  open('Name them all');const all=inRegion(),got=new Set();G={};clock(()=>`${got.size}/${all.length}`);
  map.paint=c=>got.has(c)?css('--ok'):null;
  $('q').innerHTML=`<span class="big">Every country in ${S.region}</span><small>Just type, no Enter needed</small>`;
  $('a').innerHTML='<input id="in" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Type any country"><div class="row"><button id="give">Show what I missed</button></div>';
  const i=$('in');i.focus();
  const take=c=>{got.add(c);grade(c,true);i.value='';say('✓ '+c.name,true);map.draw();G.tick();if(got.size===all.length){clearInterval(G.timer);say('All of them!',true)}};
  i.oninput=()=>{const t=norm(i.value);const c=all.find(c=>!got.has(c)&&namesOf(c).includes(t));
    // wait with "Niger" or "Guinea" while a longer name is still possible
    if(c&&!all.some(o=>o!==c&&!got.has(o)&&norm(o.name).startsWith(t)))take(c)};
  i.onkeydown=e=>{if(e.key!=='Enter')return;const c=all.find(c=>!got.has(c)&&matches(i.value,c));c?take(c):say('Not found',false)};
  $('give').onclick=()=>{clearInterval(G.timer);map.paint=c=>got.has(c)?css('--ok'):all.includes(c)?css('--no'):null;map.draw();say(all.filter(c=>!got.has(c)).slice(0,12).map(c=>c.name).join(', ')+(all.length-got.size>12?'…':''),false)};
}
function mystery(){
  open('Mystery country');const c=shuffle(inRegion().filter(c=>map.pt[c.a3].s))[0];G={};let n=1,score=100;clock(()=>`${score} pts`);
  const nb=c.borders.map(b=>by3[b]?.name).filter(Boolean);
  const clues=[`It is in ${c.region}. ${nb.length?'It has '+nb.length+' land neighbour'+(nb.length>1?'s':''):'It has no land borders'}.`,`Size: about ${Math.round(c.area).toLocaleString('en')} km²`,nb.length?'One neighbour is '+shuffle(nb)[0]:'Its name starts with '+c.name[0],silhouette(c),'Capital: '+(c.cap[0]||'none'),`<img src="${flagURL(c)}" alt="flag">`];
  layout('plain');
  $('a').innerHTML='<input id="in" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Your guess, then Enter"><div class="row"><button id="more">Another clue (−15)</button><button id="give">Give up</button></div>';
  const show=()=>$('q').innerHTML='<span class="big">Who am I?</span>'+clues.slice(0,n).map(t=>`<div class="picks">${t}</div>`).join('');
  const more=()=>{if(n<clues.length){n++;score-=15;show();G.tick()}};
  const end=ok=>{clearInterval(G.timer);layout('');map.size();map.home();map.paint=x=>x===c?css(ok?'--ok':'--no'):null;map.focus(c);grade(c,ok);
    $('q').innerHTML=`<span class="big">${c.name}</span><small>${ok?score+' points':'Next time'}</small>`;$('a').innerHTML='<div class="row"><button id="again" class="on">New mystery</button></div>';$('again').onclick=mystery};
  show();const i=$('in');i.focus();i.onkeydown=e=>{if(e.key!=='Enter'||!i.value)return;if(matches(i.value,c))end(true);else{say('Not '+i.value.replace(/[<&]/g,''),false);i.value='';more()}};
  $('more').onclick=more;$('give').onclick=()=>end(false);
}
const TWINS=[['TCD','ROU','AND','MDA'],['IDN','MCO','POL','SGP'],['IRL','CIV','ITA','MEX'],['NZL','AUS','FJI','TUV'],['NLD','LUX','FRA','RUS'],['SVN','SVK','RUS','SRB'],['COL','ECU','VEN','ARM'],['MLI','GIN','SEN','CMR'],['NOR','ISL','DNK','FIN'],['JOR','SDN','PSE','KWT'],['QAT','BHR','MLT','PER'],['NIC','SLV','HND','ARG'],['EGY','IRQ','SYR','YEM']];
function twins(){
  open('Flag look-alikes');layout('plain');const rounds=shuffle(TWINS).slice(0,8);let i=0,right=0;G={};clock(()=>`${right}/8`);
  const ask=()=>{if(!G)return;cont=null;const g=rounds[i];if(!g){clearInterval(G.timer);$('q').innerHTML=`<span class="big">${right} of 8</span>`;$('a').innerHTML='<div class="row"><button id="again" class="on">Again</button></div>';$('again').onclick=twins;return}
    const c=by3[shuffle(g)[0]];let locked=false;$('q').innerHTML=`<small>which flag belongs to</small><span class="big">${c.name}</span>`;say('');
    const box=document.createElement('div');box.className='grid';for(const a of shuffle(g)){const b=document.createElement('button');b.innerHTML=`<img src="${flagURL(by3[a])}" alt="">`;b.dataset.a=a;
      b.onclick=()=>{if(locked)return cont?.();locked=true;const ok=a===c.a3;if(ok)right++;grade(c,ok);G.tick();[...box.children].forEach(x=>{x.insertAdjacentHTML('beforeend',`<small>${by3[x.dataset.a].name}</small>`);if(x.dataset.a===c.a3)x.style.borderColor=css('--ok')});if(!ok)b.style.borderColor=css('--no');i++;hold(ask,ok)};box.append(b)}
    $('a').innerHTML='';$('a').append(box)};
  ask();
}
/* border run */
by3.LKA.borders=[]; // the source lists a border with India, but there is sea in between
/* every shortest route over land between two countries: {n: countries in between, count, list (first few)} */
function routes(from,to,max=8){
  const d={[from]:0},ways={[from]:1},q=[from];
  for(const x of q){if(x===to)break;for(const y of by3[x].borders)if(by3[y]){if(!(y in d)){d[y]=d[x]+1;ways[y]=0;q.push(y)}if(d[y]===d[x]+1)ways[y]+=ways[x]}}
  if(!(to in d))return null;
  const list=[],walk=(x,tail)=>{if(list.length>=max)return;if(x===from)return void list.push([x,...tail]);for(const y of shuffle(by3[x].borders))if(d[y]===d[x]-1)walk(y,[x,...tail])};
  walk(to,[]);return{n:d[to]-1,count:ways[to],list};
}
function route(){
  const local=['Europe','Africa','Asia','South America'].includes(S.region)?S.region:null,reg=S.runWorld||!local?'World':local;
  const keep=S.region;S.region=reg;open('Border run');S.region=keep;
  const from=C.filter(c=>(reg==='World'||c.region===reg)&&c.borders.some(b=>by3[b])),[lo,hi]=reg==='World'?[5,14]:reg==='South America'?[1,4]:[2,7];
  let a,b,best;for(let k=0;k<3000;k++){[a,b]=shuffle(from);best=routes(a.a3,b.a3);if(best&&best.n>=lo&&best.n<=hi)break}
  G={};const mine=[];let over=false,shown=null;clock(()=>`${mine.length} in between`);
  const chip=(c,cls='',k)=>`<button class="stop ${cls}" ${k===undefined?'disabled':`data-k="${k}" aria-label="Remove ${c.name}"`}>${c.name}${k===undefined?'':' ×'}</button>`;
  const touch=(x,y)=>x.borders.includes(y.a3);
  const paint=()=>{const mark=shown?shown.map(x=>by3[x]):over||S.runMark?mine:[];map.paint=c=>c===a?css('--ac'):c===b?css('--no'):mark.includes(c)?css('--ok'):null;map.draw()};
  const view=()=>{const on=over||S.runMap;const was=!mapHidden();layout(on?'run':'run solo');if(on&&!was){map.size();map.home()}paint()};
  const toggles=()=>`<div class="row tog">${local?`<button id="tw">Where: ${reg==='World'?'World':local}</button>`:''}<button id="tm">Map: ${S.runMap?'on':'off'}</button><button id="th">Highlight: ${S.runMark?'on':'off'}</button></div>`;
  const draw=()=>{
    $('q').innerHTML=`<small>travel over land in as few countries as you can</small><span class="big">${a.name} → ${b.name}</span>${toggles()}<div class="stops">${chip(a,'end')}${mine.map((c,k)=>chip(c,'',k)).join('')}${chip(b,'end')}</div>`;
    if(local)$('tw').onclick=()=>{S.runWorld=!S.runWorld;store.set('s',S);clearInterval(G.timer);route()};
    $('tm').onclick=()=>{S.runMap=!S.runMap;store.set('s',S);draw();view()};
    $('th').onclick=()=>{S.runMark=!S.runMark;store.set('s',S);draw();paint()};
    $('q').querySelectorAll('button').forEach(x=>x.onpointerdown=e=>e.preventDefault());
    $('q').querySelector('.stops').onclick=e=>{const k=e.target.dataset.k;if(k===undefined)return;mine.splice(k,1);say('');draw();paint();G.tick()};
    const st=$('q').querySelector('.stops');st.scrollTop=st.scrollHeight};
  $('a').innerHTML='<input id="in" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Next country, then Enter" enterkeyhint="next"><div class="row"><button id="give">Give up</button><button id="send" class="on go">Submit route</button></div>';
  draw();view();
  const i=$('in');i.focus();i.onkeydown=e=>{if(e.key!=='Enter'||!i.value)return;e.preventDefault();const c=C.find(c=>matches(i.value,c));
    if(!c)return say('I don\'t know that country',false);if(c===a||c===b||mine.includes(c))return say(c.name+' is already in your route',false);
    mine.push(c);i.value='';say('');draw();paint();G.tick()};
  const finish=gaveUp=>{
    if(over)return;over=true;clearInterval(G.timer);say('');i.blur();
    const full=[a,...mine,b],gaps=full.slice(1).map((c,k)=>touch(full[k],c)),ok=!gaveUp&&gaps.every(Boolean),perfect=ok&&mine.length===best.n;
    const tally=store.get('b',{}),t=tally[reg]||={played:0,perfect:0};t.played++;if(perfect)t.perfect++;store.set('b',tally);
    const bad=gaps.findIndex(g=>!g),extra=mine.length-best.n;
    const head=gaveUp?'Here is how':perfect?'Shortest route!':ok?`Arrived, ${extra} more than needed`:'No route';
    const why=gaveUp||ok?'':`<small>${full[bad].name} and ${full[bad+1].name} do not share a border</small>`;
    const line=(r,k)=>`<button class="rt" data-r="${k}">${r.map(c=>c.name).join(' → ')}</button>`;
    const more=best.count-best.list.length;
    $('q').innerHTML=`<span class="big">${head}</span>${why}<small>${a.name} → ${b.name} · shortest has ${best.n} in between</small><div class="results">${gaveUp?'':`<small>Your route (${mine.length} in between)</small>${line(full,'me')}`}
      <small>${best.count===1?'The only shortest route':best.count+' shortest routes'}. Tap one to see it on the map</small>${best.list.map((r,k)=>line(r.map(x=>by3[x]),k)).join('')}${more>0?`<small>and ${more} more</small>`:''}</div><small>${reg}: ${t.perfect} of ${t.played} runs perfect</small>`;
    const pick=k=>{shown=k==='me'?full.map(c=>c.a3):best.list[k];$('q').querySelectorAll('.rt').forEach(x=>x.classList.toggle('sel',x.dataset.r===String(k)));paint()};
    $('q').querySelectorAll('.rt').forEach(x=>x.onclick=()=>pick(x.dataset.r));
    $('a').innerHTML='<div class="row"><button id="again" class="on go">New route</button></div>';$('again').onclick=route;
    view();map.size();
    // frame every route that is shown
    const pts=[...full.map(c=>c.a3),...best.list.flat()].map(x=>map.pt[x].xy),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),pad=(Math.max(...xs)-Math.min(...xs)+Math.max(...ys)-Math.min(...ys))*.12+40;
    map.fly(map.view([Math.min(...xs)-pad,Math.min(...ys)-pad,Math.max(...xs)+pad,Math.max(...ys)+pad],map.min*14));pick(gaveUp||!ok||!perfect?0:'me')};
  $('send').onclick=()=>finish(false);$('give').onclick=()=>finish(true);
  $('send').onpointerdown=e=>e.preventDefault();
}

/* home */
const MODES=[['smart','Smart round','Picks your weakest countries. Each gets harder as you learn it: tap, then flag, shape, typing, capital.'],['all','Name them all','Type every country from memory and watch the map light up.'],['route','Border run','Travel over land in as few countries as you can, in your region or across the world.'],['mystery','Mystery country','Clues one by one. Fewer clues, more points.'],['twins','Flag look-alikes','Chad or Romania? Only the flags that fool people.']];
const SHORT={Europe:'EU',Africa:'AF',Asia:'AS','North America':'NA','South America':'SA',Oceania:'OC',World:'W'};
function board(){
  const regs=Object.keys(REG);let gold=0,n=0,h='<tr><th></th>'+regs.map(r=>`<th title="${r}">${SHORT[r]}</th>`).join('')+'</tr>';
  for(const ask in ASKS)for(const ans of ASKS[ask]){h+=`<tr><td>${ask} → ${ans}</td>`;for(const region of regs){n++;const q={region,ask,ans,len:'All'},r=record(q);if(r&&medal(r)==='gold')gold++;
    h+=`<td><button class="cell ${r?medal(r):'empty'}" data-q="${keyOf(q)}" aria-label="${region}, ${ask} to ${ans}">${r?Math.floor(r.right/r.total*100):'·'}</button></td>`}h+='</tr>'}
  $('board').innerHTML=h;$('golds').textContent=`${gold} of ${n} gold. Numbers are % right on the first try in a full round. Tap a square to set up that quiz.`;
}
$('board').onclick=e=>{const k=e.target.dataset.q;if(!k)return;[S.region,S.ask,S.ans,S.len]=k.split('|');store.set('s',S);home();$('home').scrollTo({top:0,behavior:'smooth'})};
let atlas;
function chips(id,list,cur,set){$(id).innerHTML='';for(const v of list){const b=document.createElement('button');b.textContent=v;b.className=v===cur?'on':'';b.onclick=()=>{set(v);store.set('s',S);home()};$(id).append(b)}}
function home(){
  document.body.className=S.theme;
  chips('regions',Object.keys(REG),S.region,v=>S.region=v);
  chips('ask',['Name','Flag','Capital','Shape','Map'],S.ask,v=>{S.ask=v;if(!ASKS[v].includes(S.ans))S.ans=ASKS[v].includes('Tap map')?'Tap map':'Type'});
  chips('ans',ASKS[S.ask],S.ans,v=>S.ans=v);
  chips('lens',[10,20,'All'],S.len,v=>S.len=v);
  const q=setup(),best=record(q);$('best').innerHTML=best?'High score: '+show(best):'No high score yet for this quiz';
  board();
  chips('themes',['night','paper','vivid'],S.theme,v=>S.theme=v);
  $('auto').textContent='After a right answer: '+(S.auto?'go on by itself':'wait for my tap');
  $('bord').textContent='Country borders: '+(S.borders?'on':'off');
  $('modes').innerHTML='';for(const [id,n,d] of MODES){const b=document.createElement('button');b.className='mode';b.innerHTML=`<b>${n}</b><span>${d}</span>`;b.onclick=()=>start(id);$('modes').append(b)}
  document.querySelector('meta[name=theme-color]').content=css('--bg');
  const all=inRegion();$('prog').textContent=`${all.filter(c=>lvl(c)>=1).length} of ${all.length} seen · ${all.filter(c=>lvl(c)===4).length} mastered. Brown is shaky, gold is good, green is mastered.`;
  atlas.size();atlas.build(S.region);atlas.paint=c=>lvl(c)?LV[lvl(c)]:null;atlas.home();
}
$('custom').onclick=()=>start('custom');$('back').onclick=()=>history.state?history.back():close();$('zi').onclick=()=>map.zoom(1.6);$('zo').onclick=()=>map.zoom(1/1.6);$('zr').onclick=()=>map.home();
$('auto').onclick=()=>{S.auto=!S.auto;store.set('s',S);home()};
$('bord').onclick=()=>{S.borders=!S.borders;store.set('s',S);home()};
$('reset').onclick=()=>{const b=$('reset');if(b.dataset.sure){mastery={};store.set('m',mastery);b.textContent='Reset my atlas';delete b.dataset.sure;home()}else{b.dataset.sure=1;b.textContent='Tap again to erase'}};
addEventListener('popstate',()=>{if(G)close()});
new ResizeObserver(()=>{if(G&&$('wrap').clientWidth){const k=map.w,h=map.h;map.size();if(k&&(map.w!==k||map.h!==h)){map.x+=(map.w-k)/2;map.y+=(map.h-h)/2}map.draw()}}).observe($('wrap'));
atlas=makeMap($('atlas'));home();
if('serviceWorker' in navigator){const had=navigator.serviceWorker.controller;let fresh=false;const swap=()=>{if(fresh&&!G)location.reload()};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had){fresh=true;swap()}});addEventListener('popstate',()=>setTimeout(swap));navigator.serviceWorker.register('sw.js')}
