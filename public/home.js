/* home screen: tabs, presets, training packs, score board and settings */
const MODES=[['all','Name them all','Type every country from memory and watch the map light up.'],['route','Border run','Travel over land in as few countries as you can, in your region or across the world.'],['mystery','Mystery country','Clues one by one. Fewer clues, more points.'],['twins','Flag look-alikes','Chad or Romania? Only the flags that fool people.']];
const SHORT={Europe:'EU',Africa:'AF',Asia:'AS','North America':'NA','South America':'SA',Oceania:'OC',World:'W'};
const save=()=>store.set('s',S), el=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e};
let atlas;

/* a button that asks for a second tap before it deletes something */
function twice(b,label,run){b.onclick=()=>{if(b.dataset.sure)return run();b.dataset.sure=1;b.textContent=label;setTimeout(()=>{if(b.isConnected&&b.dataset.sure)home()},3000)}}
function chips(id,list,cur,set){$(id).innerHTML='';for(const v of list){const [value,label]=Array.isArray(v)?v:[v,v],b=el('button',value===cur?'on':'');b.textContent=label;b.onclick=()=>{set(value);save();home()};$(id).append(b)}}
const scopes=()=>[...Object.keys(REG),...(members(TROUBLE).length?[[TROUBLE,'Trouble spots']]:[]),...packs.map(p=>['pack:'+p.id,p.name])];
const go=tab=>{S.tab=tab;save();home();$('pages').scrollTop=0};

function renderPlay(){
  chips('regions',scopes(),S.region,v=>S.region=v);
  const cap=t=>t[0].toUpperCase()+t.slice(1),names=list=>list.map(w=>[w,cap(LABEL[w])]),[want,how]=S.ans.split(':');
  chips('ask',names(WANTS),S.ask,v=>{S.ask=v;if(v===want)S.ans=ansOf(v==='Name'?'Capital':'Name',S.how)});
  chips('ans',names(WANTS.filter(w=>w!==S.ask)),want,v=>S.ans=ansOf(v,S.how));
  $('howbox').style.display=how?'':'none';chips('how',[['Type','Typing'],['Choose','Choosing from 4']],how,v=>{S.how=v;S.ans=ansOf(want,v)});
  chips('lens',['All',10,20,50],S.len,v=>S.len=v);
  const q=setup(),n=pool(q.region,q.ask,q.ans).length,best=q.len==='All'&&record(q);
  $('custom').textContent=`Start quiz · ${q.len==='All'?n:q.len} questions`;
  $('best').innerHTML=!REG[q.region]?'Training, no high score':q.len!=='All'?'Practice round. High scores need All.':best?'High score: '+show(best):'No high score yet for this quiz';
  $('presetbox').style.display=presets.length?'':'none';$('presets').innerHTML='';
  presets.forEach((p,k)=>{const row=el('div','item'),b=el('button','main',`<b>${quizName(p.ask,p.ans)}</b><span>${esc(scopeName(p.region))} · ${p.len==='All'?'all questions':p.len+' questions'}</span>`),x=el('button','','×');
    x.setAttribute('aria-label','Delete preset');b.onclick=()=>{Object.assign(S,{region:p.region,ask:p.ask,ans:p.ans,len:p.len});save();start('custom')};
    twice(x,'Delete?',()=>{presets.splice(k,1);store.set('p',presets);home()});row.append(b,x);$('presets').append(row)});
  const saved=presets.some(p=>p.region===S.region&&p.ask===S.ask&&p.ans===S.ans&&p.len===S.len);
  $('savepreset').textContent=saved?'Saved as preset':'Save as preset';$('savepreset').disabled=saved;
}
$('savepreset').onclick=()=>{presets.push({region:S.region,ask:S.ask,ans:S.ans,len:S.len});store.set('p',presets);home()};

function renderGames(){
  chips('regions2',scopes(),S.region,v=>S.region=v);$('modes').innerHTML='';
  for(const [id,n,d] of MODES){const b=el('button','mode',`<b>${n}</b><span>${d}</span>`);b.onclick=()=>start(id);$('modes').append(b)}
}

function renderTrain(){
  const t=members(TROUBLE),use=scope=>{S.region=scope;go('play')};$('weak').innerHTML='';
  const card=(title,text,run,off)=>{const b=el('button','mode',`<b>${title}</b><span>${text}</span>`);b.disabled=!!off;b.onclick=run;$('weak').append(b);return b};
  const d=dueCards().length,k=Object.keys(cards).length,mix=mixPairs();
  card(`Review${d?' · '+d+' due':''}`,k?`Misses come back next time, what you know comes back later. ${k} things in your review, new ones come from ${esc(scopeName(S.region))}.`:`A mix of places, flags, capitals and outlines. What you miss comes back next time, what you know comes back later. Starts with ${esc(scopeName(S.region))}.`,review).style.borderColor=css('--ac');
  card(`Mix-ups · ${mix.length}`,mix.length?mix.slice(0,3).map(m=>`${m.a.name} and ${m.b.name} (${LABEL[m.kind]})`).join(', ')+(mix.length>3?' and more':''):'Empty for now. When you take one country for another, the pair lands here.',mixups,!mix.length);
  const a=el('button','mode',`<b>Trouble spots · ${t.length}</b><span>${t.length?'Countries you got wrong lately. They leave the list as you get them right.':'Empty for now. Countries you get wrong land here by themselves.'}</span>`);a.disabled=!t.length;a.onclick=()=>use(TROUBLE);
  const b=el('button','mode',`<b>Smart round · ${esc(scopeName(S.region))}</b><span>Picks your weakest countries. Each gets harder as you learn it.</span>`);b.onclick=()=>start('smart');$('weak').append(a,b);
  $('packs').innerHTML=packs.length?'':'<p class="sub">Make a set of the countries you want to practise, then quiz it any way you like.</p>';
  packs.forEach(p=>{const row=el('div','item'),m=el('button','main',`<b>${esc(p.name)}</b><span>${p.list.length} countries</span>`),e=el('button','','Edit'),x=el('button','','×');
    x.setAttribute('aria-label','Delete pack');m.onclick=()=>use('pack:'+p.id);e.onclick=()=>edit(p);
    twice(x,'Delete?',()=>{const id='pack:'+p.id;packs=packs.filter(o=>o!==p);presets=presets.filter(o=>o.region!==id);store.set('packs',packs);store.set('p',presets);if(S.region===id){S.region='Europe';save()}home()});row.append(m,e,x);$('packs').append(row)});
  chips('regions3',Object.keys(REG),areaOf(S.region),v=>S.region=v);
  const area=areaOf(S.region),all=members(area);$('prog').textContent=`${all.filter(c=>lvl(c)>=1).length} of ${all.length} seen · ${all.filter(c=>lvl(c)===4).length} mastered. Brown is shaky, gold is good, green is mastered.`;
  $('explore').onclick=()=>explore();atlas.tap=c=>explore(c);
  atlas.size();atlas.build(area);atlas.paint=c=>lvl(c)?LV[lvl(c)]:null;atlas.home();
}

function renderScores(){
  const regs=Object.keys(REG),n={gold:0,silver:0,bronze:0};let total=0,h='<tr><th></th>'+regs.map(r=>`<th title="${r}">${SHORT[r]}</th>`).join('')+'</tr>';
  for(const ask in ASKS){h+=`<tr><th colspan="8" class="grp">Shown: ${LABEL[ask]}</th></tr>`;for(const ans of ASKS[ask]){h+=`<tr><td>${ansName(ans)}</td>`;for(const region of regs){total++;const q={region,ask,ans,len:'All'},r=record(q);if(r&&medal(r) in n)n[medal(r)]++;
    h+=`<td><button class="cell ${r?medal(r):'empty'}" data-q="${keyOf(q)}" aria-label="${region}, ${quizName(ask,ans)}">${r?Math.floor(r.right/r.total*100):'·'}</button></td>`}h+='</tr>'}}
  $('board').innerHTML=h;$('medals').innerHTML=Object.keys(n).map(k=>`<div class="${k}"><b>${n[k]}</b>${k}</div>`).join('');
  $('golds').textContent=`${n.gold} of ${total} gold. Numbers are % right on the first try with all questions. Tap a square to play it.`;
  const t=store.get('b',{});$('runs').innerHTML=Object.keys(t).length?Object.keys(t).map(r=>`<p>${r}: shortest route in <b>${t[r].perfect}</b> of ${t[r].played} runs</p>`).join(''):'<p class="sub">No runs yet.</p>';
}
$('board').onclick=e=>{const k=e.target.dataset.q;if(!k)return;[S.region,S.ask,S.ans,S.len]=k.split('|');S.how=S.ans.split(':')[1]||S.how;go('play')};

function renderSettings(){
  chips('themes',[['night','Night'],['paper','Paper'],['vivid','Vivid']],S.theme,v=>S.theme=v);
  const set=(id,label,value,flip)=>{$(id).innerHTML=`${label}<b>${value}</b>`;$(id).onclick=()=>{flip();save();home()}};
  set('bord','Country borders',S.borders?'On':'Off',()=>S.borders=!S.borders);
  set('auto','After a right answer',S.auto?'Go on by itself':'Wait for my tap',()=>S.auto=!S.auto);
  set('sinkset','Found flags and outlines',S.sink?'Move to the bottom':'Stay in place',()=>S.sink=!S.sink);
  set('syncset','Sync with the homeserver',S.sync?'On':'Off',()=>{S.sync=!S.sync;if(S.sync)sync()});$('syncinfo').textContent=syncText();
  delete $('reset').dataset.sure;$('reset').textContent='Reset my atlas';twice($('reset'),'Tap again to erase your atlas, review, mix-ups and trouble spots',()=>{mastery={};trouble={};cards={};mix={};store.set('c',cards);store.set('x',mix);store.set('m',mastery);store.set('t',trouble);home()});
}

function home(){
  document.body.className=S.theme;document.querySelector('meta[name=theme-color]').content=css('--bg');
  if(!members(S.region).length)S.region='Europe';
  document.querySelectorAll('#pages section').forEach(x=>x.classList.toggle('on',x.dataset.tab===S.tab));
  document.querySelectorAll('#nav button').forEach(x=>x.classList.toggle('on',x.dataset.go===S.tab));
  ({play:renderPlay,games:renderGames,train:renderTrain,scores:renderScores,settings:renderSettings})[S.tab]();
}
$('nav').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.go)};

/* pack editor: every country is drawn once, filters only hide tiles */
let draft=null;
function edit(p){
  draft={p,sel:new Set(p?.list),area:p?'Selected':'Europe'};$('edname').value=p?.name||'';$('edfind').value='';
  if(!$('edlist').children.length)for(const c of [...C].sort((a,b)=>a.name.localeCompare(b.name))){const b=el('button','flag',`<i style="${flagStyle(c)}"></i><small>${c.name}</small>`);b.dataset.a=c.a3;$('edlist').append(b)}
  $('edit').classList.add('open');if(!history.state)history.pushState(1,'');filter();
}
function filter(){
  const t=norm($('edfind').value),hits=t&&new Set(find($('edfind').value,'name').map(o=>o.c.a3));$('edregions').innerHTML='';
  for(const r of ['Selected',...Object.keys(REG)]){const b=el('button',r===draft.area?'on':'',r);b.onclick=()=>{draft.area=r;$('edfind').value='';filter();$('edlist').scrollTop=0};$('edregions').append(b)}
  for(const x of $('edlist').children){const c=by3[x.dataset.a],on=draft.sel.has(c.a3);x.classList.toggle('sel',on);x.hidden=t?!hits.has(c.a3):draft.area==='Selected'?!on:draft.area!=='World'&&c.region!==draft.area}
  count();
}
const count=()=>{$('edcount').textContent=`${draft.sel.size} selected. Tap a country to add or remove it.`;$('edsave').disabled=!draft.sel.size;$('edsave').style.opacity=draft.sel.size?1:.5};
$('edlist').onclick=e=>{const b=e.target.closest('.flag');if(!b)return;const a=b.dataset.a;draft.sel.has(a)?draft.sel.delete(a):draft.sel.add(a);b.classList.toggle('sel');count()};
$('edfind').oninput=()=>filter();$('newpack').onclick=()=>edit(null);
const leave=()=>history.state?history.back():shut();
const shut=()=>{draft=null;$('edit').classList.remove('open');home()};
$('edcancel').onclick=leave;
$('edsave').onclick=()=>{if(!draft.sel.size)return;const name=$('edname').value.trim()||'Pack '+(packs.length+1);
  if(draft.p)Object.assign(draft.p,{name,list:[...draft.sel]});else packs.push({id:Date.now().toString(36),name,list:[...draft.sel]});store.set('packs',packs);leave()};

$('custom').onclick=()=>start('custom');$('back').onclick=()=>history.state?history.back():close();
$('zi').onclick=()=>map.zoom(1.6);$('zo').onclick=()=>map.zoom(1/1.6);$('zr').onclick=()=>map.home();
addEventListener('popstate',()=>{if(G)close();else if(draft)shut();syncSoon()});
new ResizeObserver(()=>{if(G&&$('wrap').clientWidth){const k=map.w,h=map.h;map.size();if(k&&(map.w!==k||map.h!==h)){map.x+=(map.w-k)/2;map.y+=(map.h-h)/2}map.draw()}}).observe($('wrap'));
atlas=makeMap($('atlas'));home();sync();
// a new version takes over as soon as nothing is being played or edited
if('serviceWorker' in navigator){const had=navigator.serviceWorker.controller;let fresh=false;const swap=()=>{if(fresh&&!G&&!draft)location.reload()};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had){fresh=true;swap()}});addEventListener('popstate',()=>setTimeout(swap));navigator.serviceWorker.register('sw.js')}
