/* home screen: Play, Learn, Atlas and Scores, plus settings, favourites and packs.
   One place (S.region) counts for the quiz, the games, the atlas and the scores. */
const MODES=[['all','Name them all','Type every country'],['route','Border run','Shortest way over land'],['mystery','Mystery country','Guess from clues'],['twins','Look-alikes','Flags that fool people']];
const save=()=>store.set('s',S), el=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e};
const cap=t=>t[0].toUpperCase()+t.slice(1), countries=n=>n===1?'1 country':n+' countries';
S.tab={games:'play',train:'learn',settings:'play'}[S.tab]||S.tab;
const go=tab=>{S.tab=tab;save();home();$('pages').scrollTop=0};

/* a button that asks for a second tap before it deletes something */
function twice(b,label,run){b.onclick=()=>{if(b.dataset.sure)return run();b.dataset.sure=1;b.textContent=label;setTimeout(()=>{if(b.isConnected&&b.dataset.sure)home()},3000)}}

/* bottom sheet with choices: [value, label, note, class]. The phone's back button closes it.
   The choice runs after the sheet has left the history, so it may open another screen. */
let picking=null;
function choose(title,list,cur,done){
  $('picktitle').textContent=title;$('picklist').innerHTML='';
  for(const [v,label,note,cls] of list){const b=el('button',(v===cur?'on ':'')+(cls||''));b.textContent=label;if(note)b.append(Object.assign(el('span',''),{textContent:note}));b.onclick=()=>{picking={run:()=>done(v)};history.back()};$('picklist').append(b)}
  picking={};$('picker').classList.add('open');$('pickbox').scrollTop=0;history.pushState(2,'');
}
$('picker').onclick=e=>{if(e.target===$('picker'))history.back()};

function pickPlace(only){
  const own=only?[]:[...(members(TROUBLE).length?[[TROUBLE,'Trouble spots',countries(members(TROUBLE).length)]]:[]),...packs.map(p=>['pack:'+p.id,p.name,countries(p.list.length)])];
  choose('Where',[...Object.keys(REG).map(r=>[r,r,countries(members(r).length)]),...own],only?areaOf(S.region):S.region,v=>{S.region=v;save();home()});
}
/* every "where" button shows the same place; the atlas and scores only know real regions */
function whereButtons(area){for(const b of document.querySelectorAll('.where')){const only=S.tab!=='play',r=only?area||areaOf(S.region):S.region;b.innerHTML=`${esc(scopeName(r))} <small>${countries(members(r).length)}</small>`;b.onclick=()=>pickPlace(only)}}

function renderPlay(){
  const q=setup(),n=pool(q.region,q.ask,q.ans).length,best=q.len==='All'&&record(q),line=(id,label,value,run)=>{$(id).innerHTML=`<small>${label}</small>${value}`;$(id).onclick=run};
  line('pask','Show me',cap(LABEL[S.ask]),()=>choose('Show me the',WANTS.map(w=>[w,cap(LABEL[w])]),S.ask,v=>{if(S.ans.split(':')[0]===v)S.ans=ansOf(S.ask,S.how);S.ask=v;save();home()}));
  line('pans','I answer',cap(ansName(S.ans)),()=>choose('I answer with the',ASKS[S.ask].map(a=>[a,cap(ansName(a)),a.endsWith('Choose')?'pick from 4':a==='Flag'||a==='Shape'?'pick from all':'']),S.ans,v=>{S.ans=v;S.how=v.split(':')[1]||S.how;save();home()}));
  line('plen','Round',q.len==='All'?`All ${n}`:q.len+' questions',()=>choose('Questions per round',[['All','All '+n,REG[q.region]?'counts for high scores':''],...[10,20,50].filter(x=>x<n).map(x=>[x,x+' questions','practice'])],q.len,v=>{S.len=v;save();home()}));
  $('swap').onclick=()=>{const w=S.ans.split(':')[0];S.ans=ansOf(S.ask,S.how);S.ask=w;save();home()};
  $('best').innerHTML=!REG[q.region]?'Training, no high score':q.len!=='All'?'Practice round, no high score':best?'High score: '+show(best):'No high score yet';
  const same=p=>p.region===S.region&&p.ask===S.ask&&p.ans===S.ans&&p.len===S.len,on=presets.some(same);
  $('star').textContent=on?'★':'☆';$('star').className='icon'+(on?' on':'');$('star').setAttribute('aria-label',on?'Remove from favourites':'Add to favourites');
  $('star').onclick=()=>{presets=on?presets.filter(p=>!same(p)):[...presets,{region:S.region,ask:S.ask,ans:S.ans,len:S.len}];store.set('p',presets);home()};
  $('favbox').style.display=presets.length?'':'none';$('favs').innerHTML='';
  presets.forEach(p=>{const row=el('div','item'),b=el('button','main',`<b>${quizName(p.ask,p.ans)}</b><span>${esc(scopeName(p.region))} · ${p.len==='All'?'all questions':p.len+' questions'}</span>`),x=el('button','','⋯');x.setAttribute('aria-label','More');
    const load=()=>{Object.assign(S,{region:p.region,ask:p.ask,ans:p.ans,len:p.len});S.how=p.ans.split(':')[1]||S.how;save()};
    b.onclick=()=>{load();start('custom')};x.onclick=()=>choose(quizName(p.ask,p.ans),[['load','Change it first'],['del','Remove from favourites','','danger']],null,v=>{if(v==='load')load();else{presets=presets.filter(o=>o!==p);store.set('p',presets)}home()});
    row.append(b,x);$('favs').append(row)});
  $('modes').innerHTML='';for(const [id,name,text] of MODES){const b=el('button','mode',`<b>${name}</b><span>${text}</span>`);b.onclick=()=>start(id);$('modes').append(b)}
}

function renderLearn(){
  const d=dueCards().length,k=Object.keys(cards).length,pairs=mixPairs(),t=members(TROUBLE).length;
  $('review').innerHTML=`<b style="font-size:18px">Review</b><p class="sub">${k?`${d?d+' due now':'Nothing due, so you get new ones'}. ${Object.values(cards).filter(c=>c.b>2).length} of ${k} are solid.`:'A mix of places, flags, capitals and outlines. What you miss comes back next time.'}</p><button class="line" id="fresh" style="width:100%;margin-top:9px"><small>New from</small>${esc(scopeName(S.region))}</button><div class="row startrow"><button id="goreview" class="on go">Start review</button></div>`;
  $('goreview').onclick=review;$('fresh').onclick=()=>pickPlace();
  $('mixcard').innerHTML='';const b=el('button','mode',`<b>Mix-ups${pairs.length?' · '+pairs.length:''}</b><span>${pairs.length?pairs.slice(0,3).map(m=>`${m.a.name} and ${m.b.name}`).join(', ')+(pairs.length>3?' and more':''):'Pairs you confuse land here, to drill side by side.'}</span>`);b.style.marginTop='10px';b.disabled=!pairs.length;b.onclick=mixups;$('mixcard').append(b);
  const use=scope=>{S.region=scope;go('play')},row=(name,note,run)=>{const m=el('button','main',`<b>${esc(name)}</b><span>${note}</span>`),r=el('div','item');m.onclick=run;r.append(m);$('packs').append(r);return m};
  $('packs').innerHTML='';row('Trouble spots',t?`${countries(t)} you got wrong lately`:'Fills itself with countries you get wrong',()=>use(TROUBLE)).disabled=!t;
  packs.forEach(p=>row(p.name,countries(p.list.length),()=>choose(p.name,[['quiz','Quiz this pack'],['edit','Change the countries or name'],['del','Delete this pack','','danger']],null,v=>{
    if(v==='quiz')return use('pack:'+p.id);if(v==='edit')return edit(p);
    const id='pack:'+p.id;packs=packs.filter(o=>o!==p);presets=presets.filter(o=>o.region!==id);store.set('packs',packs);store.set('p',presets);if(S.region===id){S.region='Europe';save()}home()})));
  row('+ New pack','Choose the countries yourself',()=>edit(null));
}

const COLS7=['Name:Type','Name:Choose','Capital:Type','Capital:Choose','Flag','Shape','Map'];
function renderScores(){
  const region=areaOf(S.region),kinds=['gold','silver','bronze'],of=r=>{const n={gold:0,silver:0,bronze:0};for(const ask in ASKS)for(const ans of ASKS[ask]){const x=record({region:r,ask,ans,len:'All'});if(x&&medal(x) in n)n[medal(x)]++}return n},total=Object.values(ASKS).flat().length,n=of(region);
  $('medals').innerHTML=kinds.map(k=>`<div class="${k}"><b>${n[k]}</b>${k}</div>`).join('');
  $('board').innerHTML='<tr><th style="text-align:left">Shown</th>'+COLS7.map(a=>{const [w,h]=a.split(':');return`<th>${({Shape:'Outline',Map:'Map'})[w]||w}${h?`<br>${h==='Type'?'typed':'chosen'}`:''}</th>`}).join('')+'</tr>'+
    WANTS.map(ask=>`<tr><td>${({Shape:'Outline',Map:'Map'})[ask]||ask}</td>`+COLS7.map(ans=>{if(!ASKS[ask].includes(ans))return'<td></td>';const q={region,ask,ans,len:'All'},r=record(q);return`<td><button class="cell ${r?medal(r):'empty'}" data-q="${keyOf(q)}" aria-label="${quizName(ask,ans)}">${r?Math.floor(r.right/r.total*100):'·'}</button></td>`}).join('')+'</tr>').join('');
  $('golds').textContent='% right on the first try with all questions. Tap a square to set up that quiz.';
  $('regs').innerHTML='';for(const r of Object.keys(REG)){const m=of(r),b=el('button','reg',`<b>${r}</b><div class="bar">${kinds.map(k=>`<i class="${k}" style="width:${m[k]/total*100}%"></i>`).join('')}</div><small>${m.gold}/${total} gold</small>`);b.onclick=()=>{S.region=r;go('scores')};$('regs').append(b)}
  renderDares();
  const t=store.get('b',{});$('runs').innerHTML=Object.keys(t).length?Object.keys(t).map(r=>`<p>${r}: shortest route in <b>${t[r].perfect}</b> of ${t[r].played} runs</p>`).join(''):'<p class="sub">No runs yet.</p>';
}
$('board').onclick=e=>{const k=e.target.dataset.q;if(!k)return;[S.region,S.ask,S.ans,S.len]=k.split('|');S.how=S.ans.split(':')[1]||S.how;go('play')};

function renderSettings(){
  $('themes').innerHTML='';for(const [v,label] of [['night','Night'],['paper','Paper'],['vivid','Vivid']]){const b=el('button',v===S.theme?'on':'',label);b.onclick=()=>{S.theme=v;save();home()};$('themes').append(b)}
  const set=(id,label,value,flip)=>{$(id).innerHTML=`${label}<b>${value}</b>`;$(id).onclick=()=>{flip();save();home()}};
  set('auto','After a right answer',S.auto?'Go on by itself':'Wait for my tap',()=>S.auto=!S.auto);
  set('sinkset','Found flags and outlines',S.sink?'Move to the bottom':'Stay in place',()=>S.sink=!S.sink);
  $('myname').value=S.name||'';$('myname').oninput=()=>{S.name=$('myname').value.trim();save()};
  $('syncset').style.display=SYNC_HERE?'':'none';set('syncset','Sync with the homeserver',S.sync?'On':'Off',()=>{S.sync=!S.sync;if(S.sync)sync()});$('syncinfo').textContent=syncText();
  delete $('reset').dataset.sure;$('reset').textContent='Reset my learning progress';twice($('reset'),'Tap again to erase atlas, review and mix-ups',()=>{mastery={};trouble={};cards={};mix={};store.set('c',cards);store.set('x',mix);store.set('m',mastery);store.set('t',trouble);home()});
}

function home(){
  const playing=document.body.classList.contains('playing');document.body.className=S.theme+(playing?' playing':'');document.querySelector('meta[name=theme-color]').content=css('--bg');
  if(!members(S.region).length)S.region='Europe';
  const atlas=S.tab==='atlas';if(!atlas&&G?.atlas){G=null;$('game').style.display='none'}$('home').style.display=atlas?'none':'';
  document.querySelectorAll('#pages section').forEach(x=>x.classList.toggle('on',x.dataset.tab===S.tab));
  document.querySelectorAll('#nav button').forEach(x=>x.classList.toggle('on',x.dataset.go===S.tab));
  const due=dueCards().length,badge=document.querySelector('[data-go=learn] em');badge.textContent=due>99?'99+':due;badge.classList.toggle('show',due>0);
  ({play:renderPlay,learn:renderLearn,atlas:explore,scores:renderScores,settings:renderSettings})[S.tab]();
  if(!atlas)whereButtons();
}
$('nav').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.go)};
$('gear').onclick=()=>go('settings');$('setback').onclick=()=>go('play');

/* pack editor: every country is drawn once, filters only hide tiles */
let draft=null;
function edit(p){
  draft={p,sel:new Set(p?.list),area:p?'Selected':'Europe'};$('edname').value=p?.name||'';$('edfind').value='';
  if(!$('edlist').children.length)for(const c of [...C].sort((a,b)=>a.name.localeCompare(b.name))){const b=el('button','flag',`<i style="${flagStyle(c)}"></i><small>${c.name}</small>`);b.dataset.a=c.a3;$('edlist').append(b)}
  $('edit').classList.add('open');document.body.classList.add('playing');if(!history.state)history.pushState(1,'');filter();
}
function filter(){
  const t=norm($('edfind').value),hits=t&&new Set(find($('edfind').value,'name').map(o=>o.c.a3));$('edregions').innerHTML='';
  for(const r of ['Selected',...Object.keys(REG)]){const b=el('button',r===draft.area?'on':'',r);b.onclick=()=>{draft.area=r;$('edfind').value='';filter();$('edlist').scrollTop=0};$('edregions').append(b)}
  for(const x of $('edlist').children){const c=by3[x.dataset.a],on=draft.sel.has(c.a3);x.classList.toggle('sel',on);x.hidden=t?!hits.has(c.a3):draft.area==='Selected'?!on:draft.area!=='World'&&c.region!==draft.area}
  count();
}
const count=()=>{$('edcount').textContent=`${draft.sel.size} selected. Tap a country to add or remove it.`;$('edsave').disabled=!draft.sel.size;$('edsave').style.opacity=draft.sel.size?1:.5};
$('edlist').onclick=e=>{const b=e.target.closest('.flag');if(!b)return;const a=b.dataset.a;draft.sel.has(a)?draft.sel.delete(a):draft.sel.add(a);b.classList.toggle('sel');count()};
$('edfind').oninput=()=>filter();
const leave=()=>history.state?history.back():shut();
const shut=()=>{draft=null;$('edit').classList.remove('open');document.body.classList.remove('playing');home()};
$('edcancel').onclick=leave;
$('edsave').onclick=()=>{if(!draft.sel.size)return;const name=$('edname').value.trim()||'Pack '+(packs.length+1);
  if(draft.p)Object.assign(draft.p,{name,list:[...draft.sel]});else packs.push({id:Date.now().toString(36),name,list:[...draft.sel]});store.set('packs',packs);leave()};

$('custom').onclick=()=>start('custom');$('back').onclick=()=>history.state?history.back():close();
$('zi').onclick=()=>map.zoom(1.6);$('zo').onclick=()=>map.zoom(1/1.6);$('zr').onclick=()=>map.home();
addEventListener('popstate',()=>{
  if(picking){const {run}=picking;picking=null;$('picker').classList.remove('open');run?.();return}
  if(G&&!G.atlas)close();else if(draft)shut();syncSoon()});
new ResizeObserver(()=>{if(G&&$('wrap').clientWidth){const k=map.w,h=map.h;map.size();if(k&&(map.w!==k||map.h!==h)){map.x+=(map.w-k)/2;map.y+=(map.h-h)/2}map.draw()}}).observe($('wrap'));
home();sync();readLink();addEventListener('hashchange',readLink);
// a new version takes over as soon as nothing is being played or edited
if('serviceWorker' in navigator){const had=navigator.serviceWorker.controller;let fresh=false;const swap=()=>{if(fresh&&!(G&&!G.atlas)&&!draft&&!picking)location.reload()};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had){fresh=true;swap()}});addEventListener('popstate',()=>setTimeout(swap));navigator.serviceWorker.register('sw.js')}
