/* Challenges: a round is fully described by its setup and a seed, so a link gives a friend the same questions,
   order and choices. Nothing is stored on a server, the link carries the score to beat. */
const newSeed=()=>Math.random()*2**31|0;
function seeded(text){ // small hash and generator, the same on every device
  let h=2166136261;for(const x of String(text)){h^=x.charCodeAt(0);h=Math.imul(h,16777619)}
  return()=>{h=h+0x6D2B79F5|0;let t=Math.imul(h^h>>>15,1|h);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
}
/* r: {region, ask, ans, len, seed, list?, from?: {name, right, ms}} */
function playRound(r){
  if(r.list){guest={name:'Pack',list:r.list};r={...r,region:'pack:guest'}}
  const all=pool(r.region,r.ask,r.ans);if(!all.length)return;
  // a pack or the trouble list can change, so the round keeps its own countries
  if(!REG[r.region]&&!r.list)r.list=all.map(c=>c.a3);
  const list=shuffle(all,seeded(r.seed)),best=!r.from&&r.len==='All'&&REG[r.region]&&record(r);playScope=r.region;
  quiz(quizName(r.ask,r.ans),(r.len==='All'?list:list.slice(0,r.len)).map(c=>({c,ask:r.ask,ans:r.ans})),r.seed);
  G.setup=r;G.round=r;G.again=()=>playRound(r.from?r:{...r,seed:newSeed()});
  const goal=r.from?`${esc(r.from.name)}: ${r.from.right}/${G.total} · ${time(r.from.ms)}`:best?`best ${best.right}/${best.total} · ${time(best.ms)}`:'';
  if(goal)$('title').innerHTML+=`<small>${goal}</small>`;
}
/* the result line against a friend */
function versus(){
  const r=G.round;if(!r?.from)return'';const mine={right:G.right,total:G.total,ms:G.elapsed()},their={right:r.from.right,total:G.total,ms:r.from.ms},name=esc(r.from.name);
  remember(r,mine);const won=beats(mine,their);
  return`<small class="${won?'win':'lose'}">${won?`You beat ${name}!`:`${name} stays ahead`}</small><small>You ${mine.right}/${G.total} in ${time(mine.ms)} · ${name} ${their.right}/${G.total} in ${time(their.ms)}</small>`;
}

const encode=o=>btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const decode=t=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))));
// the homeserver is private, so there is nothing to share from there until a public address exists
const SHARE=/\.ts\.net$/.test(location.hostname)?'':location.origin+location.pathname;
const link=(r,score)=>SHARE+'#c='+encode([1,r.list?r.list.join(''):r.region,r.ask,r.ans,r.len,r.seed,S.name||'A friend',score.right,Math.round(score.ms)]);
/* links come from outside, so every field is checked */
function parse(text){
  try{
    const [v,place,ask,ans,len,seed,name,right,ms]=decode(text),list=REG[place]?undefined:String(place).match(/.{3}/g)?.filter(a=>by3[a]);
    const whole=n=>Number.isInteger(n)&&n>=0;
    if(v!==1||(!REG[place]&&!list?.length)||!ASKS[ask]?.includes(ans)||![10,20,50,'All'].includes(len)||!Number.isInteger(seed)||!whole(right)||!whole(ms))return null;
    const r={region:list?'pack:guest':place,ask,ans,len,seed,...(list&&{list}),from:{name:String(name).slice(0,20)||'A friend',right,ms}};
    return right<=roundSize(r)?r:null;
  }catch{return null}
}
const roundCountries=r=>(r.list?C.filter(c=>r.list.includes(c.a3)):members(r.region)).filter(c=>(r.ask!=='Shape'&&r.ans!=='Shape')||c.a3!=='TUV');
const roundSize=r=>{const n=roundCountries(r).length;return r.len==='All'?n:Math.min(n,r.len)};
const roundName=r=>`${r.list?'A pack':r.region} · ${roundSize(r)} questions`;
function readLink(){
  const m=location.hash.match(/^#c=([\w-]+)$/);if(!m||(G&&!G.atlas)||draft||picking)return;history.replaceState(null,'',location.pathname);
  const r=parse(m[1]);if(!r)return choose('This challenge link does not work',[['ok','Close','it may be cut off']],null,()=>{});
  const mine=dares().find(d=>d.r.seed===r.seed)?.mine,score=x=>`${x.right}/${roundSize(r)} in ${time(x.ms)}`;
  if(mine)remember(r,mine);
  choose(mine?`${r.from.name} played your round: ${score(r.from)}. You had ${score(mine)}`:`${r.from.name} challenges you`,[['play',mine?'Play it again':'Play',`${score(r.from)} to beat`],['no',mine?'Close':'Not now']],'play',v=>{if(v==='play')playRound(r);else home()});
  $('picktitle').append(Object.assign(el('p','sub'),{textContent:`${quizName(r.ask,r.ans)} · ${roundName(r)}`}));
}

/* rounds played against friends, newest first, only on this device */
const dares=()=>store.get('dares',[]);
function remember(r,mine){
  const all=dares(),old=all.find(d=>d.r.seed===r.seed),from=r.from||old?.r.from,best=old&&!beats({...mine,total:1},{...old.mine,total:1})?old.mine:{right:mine.right,ms:mine.ms};
  store.set('dares',[{r:{...r,...(from&&{from})},mine:best},...all.filter(d=>d!==old)].slice(0,20));
}
function renderDares(){
  const all=dares();$('dares').innerHTML=all.length?'<h2>Challenges</h2>':'';
  for(const {r,mine} of all){const row=el('div','item'),b=el('button','main',`<b>${quizName(r.ask,r.ans)}</b><span>${roundName(r)}<br>You ${mine.right} in ${time(mine.ms)}${r.from?` · ${esc(r.from.name)} ${r.from.right} in ${time(r.from.ms)}`:' · waiting for an answer'}</span>`),x=el('button','','Share');
    b.onclick=()=>playRound(r);x.onclick=()=>send(r,mine,x);row.append(b,x);$('dares').append(row)}
}
async function send(r,score,button){
  const url=link(r,score),text=`Geodude: ${quizName(r.ask,r.ans)}, ${roundName(r)}. I got ${score.right} in ${time(score.ms)}. Can you beat me?`;
  try{if(navigator.share)await navigator.share({title:'Geodude challenge',text,url});else{await navigator.clipboard.writeText(text+' '+url);button.textContent='Link copied'}remember(r,score)}
  catch(e){if(e.name!=='AbortError')button.textContent='Sharing failed'}
}
/* asks for a name the first time */
function dare(r,score){
  if(S.name)return send(r,score,$('dare'));
  const row=$('dare').parentElement;row.innerHTML='<input id="dname" maxlength="20" placeholder="Your name for friends"><button id="dare" class="on">Share</button>';const i=$('dname');i.focus();
  const ok=()=>{S.name=i.value.trim();if(!S.name)return i.focus();store.set('s',S);send(r,score,$('dare'))};$('dare').onclick=ok;i.onkeydown=e=>{if(e.key==='Enter'){e.stopPropagation();ok()}};
}
