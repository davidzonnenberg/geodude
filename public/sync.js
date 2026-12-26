/* Sync: one JSON file on the homeserver, merged on the device.
   Every entry (a country, a card, a pack) has the time it last changed; the newest one wins, also for deletions.
   Records keep the best score. Settings stay on the device. */
const SYNCED=['m','t','c','x','b','packs','p','r','n'],URLS='sync/';
// a public copy has no homeserver behind it
const SYNC_HERE=!/\.github\.io$/.test(location.hostname);
let stamps=store.get('ts',{}),syncState=store.get('synced',null),syncError='',timer=0,busy=false;
const presetKey=p=>[p.region,p.ask,p.ans,p.len].join('|');
const flat=(k,v)=>!v?{}:k==='packs'?Object.fromEntries(v.map(p=>[p.id,p])):k==='p'?Object.fromEntries(v.map(p=>[presetKey(p),p])):v;
const unflat=(k,o)=>k==='packs'||k==='p'?Object.values(o):o;

store.touch=(k,v)=>{
  if(!SYNCED.includes(k))return;const old=flat(k,store.get(k,null)),now=flat(k,v),t=Date.now();let changed=false;
  for(const key of new Set([...Object.keys(old),...Object.keys(now)]))if(JSON.stringify(old[key])!==JSON.stringify(now[key])){stamps[k+'|'+key]=t;changed=true}
  if(changed){store.set('ts',stamps);syncSoon()}
};
function merge(a,b){
  const out={v:1,data:{},ts:{}};
  for(const k of SYNCED){const x=a.data?.[k]||{},y=b.data?.[k]||{},o=out.data[k]={};
    const keys=new Set([...Object.keys(x),...Object.keys(y)]);for(const s of [a,b])for(const t in s.ts)if(t.startsWith(k+'|'))keys.add(t.slice(k.length+1));
    for(const key of keys){const id=k+'|'+key,p=x[key],q=y[key],tp=a.ts?.[id]||(p===undefined?0:1),tq=b.ts?.[id]||(q===undefined?0:1);let win;
      if(k==='r')win=!p?q:!q?p:beats(q,p)?q:p;else if(k==='n')win=Math.max(p||0,q||0);
      else win=tp===tq?(p??q):tp>tq?p:q;
      if(win!==undefined)o[key]=win;const t=Math.max(a.ts?.[id]||0,b.ts?.[id]||0);if(t)out.ts[id]=t}}
  return out;
}
const local=()=>({v:1,data:Object.fromEntries(SYNCED.map(k=>[k,flat(k,k==='r'?records:store.get(k,null))])),ts:stamps});
function apply(state){
  const touch=store.touch;store.touch=null;for(const k of SYNCED)store.set(k,unflat(k,state.data[k]));stamps=state.ts;store.set('ts',stamps);store.touch=touch;
  mastery=store.get('m',{});trouble=store.get('t',{});cards=store.get('c',{});mix=store.get('x',{});packs=store.get('packs',[]);presets=store.get('p',[]);records=loadRecords();
}
// same content, whatever the order of the keys
const canon=v=>JSON.stringify(v,(_,o)=>o&&typeof o==='object'&&!Array.isArray(o)?Object.fromEntries(Object.entries(o).sort(([a],[b])=>a<b?-1:1)):o);
const put=(name,body)=>fetch(URLS+name,{method:'PUT',body,headers:{'Content-Type':'application/json'}}).then(r=>{if(!r.ok)throw Error('save '+r.status)});
async function sync(){
  const playing=()=>(G&&!G.atlas)||draft;
  if(!S.sync||!SYNC_HERE||busy||playing())return;busy=true;let changed=false;
  try{
    const r=await fetch(URLS+'state.json',{cache:'no-store'});let remote={};
    if(r.ok){remote=await r.json();if(remote.v!==1)throw Error('unknown file')}else if(r.status!==404)throw Error('load '+r.status);
    if(playing())return; // a round started meanwhile, the next sync picks it up
    const mine=local(),all=merge(mine,remote);changed=canon(all.data)!==canon(mine.data);apply(all);
    if(canon(all)!==canon(remote)){const text=JSON.stringify(all);await put('state.json',text);
      // one copy per weekday, so there is always a week of backups
      const day=new Date().toDateString();if(store.get('day','')!==day){await put(`day-${new Date().getDay()}.json`,text);store.set('day',day)}}
    syncState=Date.now();store.set('synced',syncState);syncError='';
  }catch(e){syncError=e.message||'error'}
  finally{busy=false;if(G?.atlas)map.draw();else if(!playing()&&(changed||S.tab==='settings'))home()}
}
function syncSoon(){clearTimeout(timer);timer=setTimeout(sync,2500)}
const syncText=()=>!S.sync||!SYNC_HERE?'Scores, packs and progress stay on this device only.':syncError?'The homeserver can\'t be reached right now. Everything is safe on this device and syncs later.':syncState?`Last synced ${new Date(syncState).toLocaleString([],{dateStyle:'medium',timeStyle:'short'})}. Scores, packs and progress are the same on all your devices.`:'Not synced yet.';
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});addEventListener('online',sync);
