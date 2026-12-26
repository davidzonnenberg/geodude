/* learning: review by session, mix-up drills and the atlas you can tap */

/* Review. A card is one skill for one country, such as "NLD|Flag": b is how well it is known, d the review session it is due in.
   Spacing counts review sessions, not days. */
let cards=store.get('c',{}),mix=store.get('x',{});
const SKILLS=['Map','Flag','Capital','Shape'],GAPS=[1,2,4,8,16],SIZE=15;
const session=()=>store.get('n',{n:0}).n;
const dueCards=(n=session()+1)=>Object.keys(cards).filter(k=>cards[k].d<=n);
const question=(skill,b)=>({
  Map:b<3?['Name','Map']:['Map','Name:Type'],
  Flag:b<1?['Flag','Name:Choose']:['Flag','Name:Type'],
  Capital:b<1?['Name','Capital:Choose']:b<3?['Name','Capital:Type']:['Capital','Name:Type'],
  Shape:b<1?['Shape','Name:Choose']:['Shape','Name:Type']})[skill];
function review(){
  const n=session()+1;store.set('n',{n});
  let keys=dueCards(n).sort((x,y)=>cards[x].d-cards[y].d||cards[x].b-cards[y].b).slice(0,SIZE);
  const fresh=shuffle(inRegion().flatMap(c=>SKILLS.filter(s=>(s!=='Shape'||c.a3!=='TUV')&&!cards[c.a3+'|'+s]).map(s=>c.a3+'|'+s)));
  keys.push(...fresh.slice(0,Math.min(SIZE-keys.length,keys.length?8:SIZE)));
  // nothing due and nothing new: take what would come back first
  if(keys.length<5)keys.push(...Object.keys(cards).filter(k=>!keys.includes(k)).sort((x,y)=>cards[x].d-cards[y].d).slice(0,SIZE-keys.length));
  const items=keys.map(k=>{const [a,skill]=k.split('|'),c=by3[a],[ask,ans]=question(skill,cards[k]?.b||0);return{c,ask,ans,card:k,area:c.region}});
  // two questions about one country should not follow each other
  const list=shuffle(items);for(let i=1;i<list.length;i++)if(list[i].c===list[i-1].c){const j=list.findIndex((q,j)=>j>i&&q.c!==list[i].c);if(j>0)[list[i],list[j]]=[list[j],list[i]]}
  quiz('Review',list);G.again=review;
  G.note=()=>{const back=keys.filter(k=>cards[k]&&cards[k].d<=n+1).length;return back?`${back} of these come back in your next review`:'None of these come back in your next review'};
}
/* called once per question, with the first answer; a miss in any quiz puts that skill in the review */
function learn(item,ok,hit){
  const {c,ask,ans}=item,want=ans.split(':')[0],n=session();
  if(item.card){const b=cards[item.card]?.b||0;cards[item.card]=ok?{b:Math.min(b+1,GAPS.length),d:n+GAPS[Math.min(b+1,GAPS.length-1)]}:{b:Math.max(0,b-2),d:n+1};store.set('c',cards)}
  else if(!ok){for(const s of [ask,want])if(s!=='Name'&&(s!=='Shape'||c.a3!=='TUV'))cards[c.a3+'|'+s]={b:0,d:0};store.set('c',cards)}
  if(!ok&&hit&&hit!==c)confuse(ask==='Name'?want:ask,c,hit,1);
}

/* Mix-ups: pairs taken for one another, per kind (flag, outline, capital or place) */
function confuse(kind,a,b,by){const k=[kind,...[a.a3,b.a3].sort()].join('|'),v=(mix[k]||0)+by;if(v>0)mix[k]=Math.min(v,5);else delete mix[k];store.set('x',mix)}
const mixPairs=()=>Object.keys(mix).sort((x,y)=>mix[y]-mix[x]).map(k=>{const [kind,a,b]=k.split('|');return{k,kind,a:by3[a],b:by3[b]}}).filter(m=>m.a&&m.b);
function mixups(){
  const pairs=mixPairs().slice(0,6);if(!pairs.length)return;open('Mix-ups');
  // every pair comes back three times, in between the others
  const rounds=[0,1,2].flatMap(()=>shuffle(pairs)).map(m=>({m,c:Math.random()<.5?m.a:m.b}));
  const slips=new Map();let i=0,right=0;G={};clock(()=>`${right}/${rounds.length}`);
  const pic=(c,kind)=>kind==='Flag'?`<i style="${flagStyle(c)}"></i>`:silhouette(c);
  const ask=()=>{
    if(!G)return;cont=null;say('');const r=rounds[i];
    if(!r){clearInterval(G.timer);for(const m of pairs)confuse(m.kind,m.a,m.b,slips.get(m)?1:-1);
      const left=pairs.filter(m=>mix[m.k]);layout('plain');$('q').innerHTML=`<span class="big">${right} of ${rounds.length}</span><small>${left.length?'Still mixed up: '+left.map(m=>`${m.a.name} and ${m.b.name}`).join(', '):'All pairs untangled'}</small>`;
      $('a').innerHTML='<div class="row"><button id="again" class="on go">'+(mixPairs().length?'Again':'Done')+'</button></div>';$('again').onclick=()=>mixPairs().length?mixups():$('back').onclick();return}
    const {m,c}=r,o=c===m.a?m.b:m.a;let locked=false;
    const settle=(x,mark)=>{if(locked)return cont?.();locked=true;const ok=x===c;if(ok)right++;else slips.set(m,1);grade(c,ok);mark(ok);
      say(ok?`✓ <b>${c.name}</b>`:`That is ${x.name}. ${m.kind==='Map'?c.name+' is green.':''}`,ok);G.tick();i++;hold(ask,ok)};
    if(m.kind==='Map'){
      layout('');map.size();const area=c.region===o.region?c.region:'World';if(map.area!==area)map.build(area);map.home();map.paint=x=>x===c||x===o?css('--ac'):null;
      const p=[map.pt[c.a3].xy,map.pt[o.a3].xy],pad=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])*.7+35;
      map.fly(map.view([Math.min(p[0][0],p[1][0])-pad,Math.min(p[0][1],p[1][1])-pad,Math.max(p[0][0],p[1][0])+pad,Math.max(p[0][1],p[1][1])+pad],map.closest()));
      $('q').innerHTML=`<small>tap the right one</small><span class="big">${c.name}</span>`;$('a').innerHTML='';
      map.tap=x=>{if(x===c||x===o)settle(x,ok=>{map.paint=y=>y===c?css('--ok'):y===o&&!ok?css('--no'):null;map.draw()})};return}
    layout('solo');
    const pictures=m.kind!=='Capital',back=pictures&&Math.random()<.5; // sometimes the picture is the question
    $('q').innerHTML=m.kind==='Capital'?`<small>what is the capital of</small><span class="big">${c.name}</span>`:back?prompt(c,m.kind)+'<small>which country?</small>':`<small>which ${LABEL[m.kind]} belongs to</small><span class="big">${c.name}</span>`;
    const box=el('div','pair');
    for(const x of shuffle([c,o])){const b=el('button',pictures&&!back?'flag':'',pictures&&!back?pic(x,m.kind)+'<small></small>':m.kind==='Capital'?x.cap[0]:x.name);b.dataset.c=x.a3;
      b.onclick=()=>settle(x,ok=>{for(const y of box.children){const z=by3[y.dataset.c];y.style.boxShadow=z===c?`0 0 0 4px ${css('--ok')}`:!ok?`0 0 0 4px ${css('--no')}`:'';if(pictures&&!back)y.lastChild.textContent=z.name}});box.append(b)}
    $('a').innerHTML='';$('a').append(box)};
  ask();
}

/* the atlas: tap or find a country to learn about it */
const level=k=>!cards[k]?'new':cards[k].b<1?'shaky':cards[k].b<3?'learning':'solid';
function explore(first){
  const area=areaOf(S.region),all=members(area);open('',true);layout('explore');G={done:false,atlas:true};$('title').innerHTML='<button class="where"></button>';whereButtons(area);$('stat').textContent=`${all.filter(c=>lvl(c)===4).length}/${all.length} mastered`;map.size();map.home();
  let now=null;map.paint=c=>c===now?css('--ac'):lvl(c)?LV[lvl(c)]:null;
  $('a').innerHTML=inputBox('Find a country');
  const sheet=$('sheet'),hide=()=>{now=null;sheet.classList.remove('open');map.draw()};
  const show=c=>{now=c;$('in').value='';$('sug').innerHTML='';$('in').blur();
    if(area!=='World'&&c.region!==map.area){map.build(c.region);map.home()}
    const near=c.borders.map(b=>by3[b]).filter(Boolean),mixed=mixPairs().filter(m=>m.a===c||m.b===c);
    sheet.innerHTML=`<div class="head"><i style="${flagStyle(c)}"></i><div><b>${c.name}</b><small>${c.cap.join(', ')||'No capital'}</small><br><small>${c.region} · ${Math.round(c.area).toLocaleString('en')} km²</small></div><button id="shut" aria-label="Close">×</button></div>
      <div class="row">${SKILLS.map(s=>`<span class="tag">${LABEL[s]}: <b style="color:var(--${{shaky:'no',learning:'ac',solid:'ok',new:'mut'}[level(c.a3+'|'+s)]})">${level(c.a3+'|'+s)}</b></span>`).join('')}</div>
      ${near.length?`<div class="row"><small>Neighbours</small>${near.map(x=>`<button data-c="${x.a3}">${x.name}</button>`).join('')}</div>`:'<div class="row"><small>No land borders</small></div>'}
      ${mixed.length?`<div class="row"><small>You mix it up with</small>${mixed.map(m=>{const x=m.a===c?m.b:m.a;return`<button data-c="${x.a3}">${x.name} (${LABEL[m.kind]})</button>`}).join('')}</div>`:''}
      <div class="row"><button id="queue">Put it in my next review</button></div>`;
    sheet.classList.add('open');sheet.scrollTop=0;$('shut').onclick=hide;
    $('queue').onclick=()=>{for(const s of SKILLS)if(s!=='Shape'||c.a3!=='TUV')cards[c.a3+'|'+s]={b:cards[c.a3+'|'+s]?.b||0,d:0};store.set('c',cards);show(c);$('queue').textContent='In your next review';$('queue').disabled=true};
    map.focus(c,sheet.offsetHeight/2)};
  sheet.onclick=e=>{const a=e.target.dataset.c;if(a)show(by3[a])};
  map.tap=c=>c?show(c):hide();typing('name',show,{focus:false});
  if(first)show(first);
}
