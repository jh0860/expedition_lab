import {overview,cardStats,label,colors,timeline,inspect,eventLabel} from './lab-model.js';
import {mapMarkup} from './replay-map.js';
import {cards,pileLabels} from './card-definitions.js';
import {commissions} from './commissions.js';
import {resourceRow} from './resource-display.js';
import {cardArtwork} from './card-art.js';
import {describeCard,cardArtType} from './card-rules.js';

const $=id=>document.getElementById(id);
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const round=v=>v==null?'—':+v.toFixed(1);
const pct=v=>v==null?'—':round(v*100)+'%';
const params=()=>new URLSearchParams(location.search);
const datasets=['classic-02','tactical-02','specialists','adaptive'];
const newRoster=()=>datasets.indexOf(dataset)>=2;
const batches=new Map();
const local=()=>dataset==='local';
const batchTitle=()=>local()?'Local':['Classic','Tactical','Specialists','Adaptive'][datasets.indexOf(dataset)];
const title=bot=>local()?bot.replaceAll(' / ',' · '):label(bot.split(' / ')[0]);
let dataset='classic-02',size=2,tab='games',model,games,page=0,sort='',direction=-1;
let tape,line,n=0,timer,request=0,external=false;
const setMessage=text=>{$('message').hidden=!text;$('message').textContent=text;};
const press=(selector,key,value)=>document.querySelectorAll(selector).forEach(b=>b.setAttribute('aria-pressed',b.dataset[key]===String(value)));
function fail(error){
  setMessage('Could not open this data. '+error.message);
  $('viewer').hidden=true;$('dash').hidden=false;
}
async function read(response){
  if(response.ok===false)throw Error('File unavailable ('+response.status+'). Check that the reports folders were published.');
  const bytes=new Uint8Array(await response.arrayBuffer());
  if(bytes[0]===31&&bytes[1]===139){
    if(!globalThis.DecompressionStream)throw Error('Use a browser with gzip support.');
    return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}
function get(set,part){
  const key=set+'/'+part;
  if(!batches.has(key))batches.set(key,fetch('reports/'+set+'/'+part+'.json.gz').then(read).catch(e=>{batches.delete(key);throw e;}));
  return batches.get(key);
}
function link(game,step){
  const q=new URLSearchParams({set:dataset,size,tab});
  if(game) {q.set('game',game);q.set('step',step);}
  return '?'+q;
}
function navigate(game,step=0){
  history.pushState({},'',link(game,step));load();
}
function showStats(){
  const {groups,highlights,rounds,seeds,finished,actions}=model;
  $('metrics').innerHTML=[[finished+' / '+games.length,'Completed'],[seeds,'Map seeds'],[rounds,'Median rounds'],[actions.toLocaleString(),'Actions']].map(([v,k])=>`<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('');
  $('tag').textContent=batchTitle();
  $('sets').title=newRoster()?'Same four specialists. Adaptive can change focus during play.':'Classic and Tactical use the original roster.';
  $('rank').innerHTML=groups.map(g=>`<div class="rank"><div class="flex"><b>${title(g.bot)}</b><span class="hint">${g.wins} / ${g.seats.length} wins</span><strong>${pct(g.rate)}</strong></div><div class="strip">${g.income.map((v,i)=>`<i style="width:${v*2}%" title="${['Treasure','Cards','Commissions'][i]} · ${round(v)}"></i>`).join('')}</div></div>`).join('');
  $('picks').innerHTML=highlights.map(([reason,value,g,at],i)=>`<button class="pick" data-game="${g.id}" data-at="${Number(at)||0}"><span class="icon">${['♛','⚑','◆','✦','✧','✵'][i]}</span><span class="desc"><b>${reason}</b><span class="hint">${g.id}</span></span><span class="value">${esc(value)} ›</span></button>`).join('');
  const old=$('strategy').value;
  $('strategy').replaceChildren(new Option('All strategies',''),...groups.map(g=>new Option(title(g.bot),title(g.bot))));
  if(groups.some(g=>title(g.bot)===old))$('strategy').value=old;
  press('[data-size]','size',size);press('[data-set]','set',dataset);
}
function table(headers,rows){
  if(!sort||!(sort in headers))sort=Object.keys(headers)[0];
  const keys=Object.keys(headers);
  rows.sort((a,b)=>{
    const x=a[sort],y=b[sort];
    if(x==null||y==null)return (x==null)-(y==null);
    return direction*(typeof x==='string'?x.localeCompare(y,undefined,{numeric:true}):x-y);
  });
  const pages=Math.max(1,Math.ceil(rows.length/12));
  page=Math.min(page,pages-1);
  const head=keys.map(k=>`<th><button data-sort="${k}">${headers[k]}${sort===k?(direction===1?' ↑':' ↓'):''}</button></th>`).join('');
  const body=rows.slice(page*12,page*12+12).map(row=>'<tr>'+keys.map(k=>{
    let value=row[k]??'—';
    if(['rate','use','classic','tactical'].includes(k))value=pct(row[k]);
    if(k==='diff')value=(row[k]>0?'+':'')+round(row[k]*100)+' pp';
    value=esc(value);
    if(k==='id'&&tab==='games')value=`<button class="link" data-game="${row.id}">${row.id}</button>`;
    return '<td>'+value+'</td>';
  }).join('')+'</tr>').join('');
  $('results').innerHTML=rows.length?'<table><thead><tr>'+head+'</tr></thead><tbody>'+body+'</tbody></table>':'No matching results.';
  $('page').textContent=(page+1)+' / '+pages+' · '+rows.length+' rows';
  $('paging').hidden=pages===1;$('prevPage').disabled=!page;$('nextPage').disabled=page+1>=pages;
}
async function showRows(){
  const q=$('query').value.toLowerCase(),strategy=$('strategy').value;
  const matches=p=>!strategy||title(p.bot)===strategy;
  press('[data-tab]','tab',tab);
  $('query').hidden=tab==='compare';
  $('query').placeholder='Search '+tab;
  if(tab==='cards'){
    $('caption').textContent='Offers count distinct resource choices. Automatic gains and purchases are separate. Double use counts copies played and converted on the same turn.';
    const rows=cardStats(model.players.filter(matches)).filter(r=>(r.name+' '+r.source).toLowerCase().includes(q));
    table({name:'Card',source:'Source',offered:'Offered',chosen:'Taken',rate:'Pick %',automatic:'Auto',bought:'Bought',drawn:'Drawn',played:'Played',use:'Play %',converted:'Converted',playedThenConverted:'Double use',destroyed:'Destroyed',neverDrawn:'Never drawn',standing:'Standing'},rows);
  }else if(tab==='compare'){
    const token=request;
    const sets=await Promise.all((newRoster()?datasets.slice(2):datasets.slice(0,2)).map(async key=>overview((await get(key,'statistics')).filter(g=>g.players.length===size))));
    if(token!==request||tab!=='compare')return;
    $('caption').textContent='Same map seeds and seats. Every bot changes style together. Differences are in percentage points. The last four columns describe the selected set.';
    const rows=model.groups.filter(matches).map(g=>{
      const [c,t]=sets.map(m=>m.groups.find(x=>title(x.bot)===title(g.bot)));
      return {name:title(g.bot),classic:c.rate,tactical:t.rate,diff:t.rate-c.rate,round:g.round,loss:round(g.loss),opening:+g.opening.toFixed(2),decisions:round(g.decisions)};
    });
    table({name:'Strategy',classic:newRoster()?'Specialists':'Classic',tactical:newRoster()?'Adaptive':'Tactical',diff:'Change',round:'Win round¹',loss:'Mean loss score',opening:'Gains / turn²',decisions:'Mean choices'},rows);
    $('caption').textContent+=' ¹ Median. ² First five turns.';
  }else{
    $('caption').textContent=(newRoster()?(dataset==='adaptive'?'Specialists may change focus as conditions change. ':'Specialists keep their individual priorities. '):'')+'Select a game to review it from setup. Scores are in seat order. The strategy filter includes every game that bot played.';
    table({id:'Replay',seed:'Seed',winner:'Winner',rounds:'Rounds',scores:'Standing',leadChanges:'Lead changes',actions:'Actions'},
      games.filter(g=>g.players.some(matches)).map(g=>({...g,winner:g.winner===null?'Unfinished':title(g.players[g.winner].bot),scores:g.players.map(p=>p.standing).join(' / ')}))
      .filter(g=>(g.id+' '+g.winner+' '+g.players.map(p=>title(p.bot)).join(' ')).toLowerCase().includes(q)));
  }
}
function resetRows(){page=0;sort=tab==='cards'?'offered':tab==='compare'?'tactical':'id';direction=tab==='games'?1:-1;}
async function load(){
  clearInterval(timer);timer=null;$('play').textContent='Play';
  const token=++request,q=params();
  dataset=datasets.includes(q.get('set'))||q.get('set')==='local'&&batches.has('local/statistics')?q.get('set'):datasets[0];
  size=Number(q.get('size'))||2;
  tab=['cards','compare'].includes(q.get('tab'))?q.get('tab'):'games';
  try{
    if(q.get('set')==='local'&&!local())throw Error('Reopen the local batch after refreshing this page.');
    if(q.has('game')){
      setMessage('Checking the recording…');
      const tapes=await get(dataset,'replays');
      if(token!==request)return;
      const game=tapes.find(t=>t.id===q.get('game'));
      if(!game)throw Error('Unknown game ID.');
      await openTape(game,Number(q.get('step')),token,false);
    }else{
      const data=await get(dataset,'statistics');
      if(token!==request)return;
      for(const b of document.querySelectorAll('[data-size]'))b.hidden=!data.some(g=>g.players.length===+b.dataset.size);
      document.querySelector('[data-tab=compare]').hidden=local();
      if(tab==='compare'&&local())tab='games';
      if(!data.some(g=>g.players.length===size))size=data[0].players.length;
      games=data.filter(g=>g.players.length===size);
      model=overview(games);resetRows();showStats();
      $('dash').hidden=false;$('viewer').hidden=true;setMessage('');
      await showRows();
    }
  }catch(error){if(token===request)fail(error);}
}
function pause(){if(timer&&!external)history.replaceState({},'',link(tape.id,n));clearInterval(timer);timer=null;$('play').textContent='Play';}
function playback(){
  if(timer)return pause();
  if(n===line.count)seek(0);
  $('play').textContent='Pause';
  timer=setInterval(()=>{seek(n+1);if(n===line.count)pause();},+$('rate').value);
}
async function openTape(game,at,token,imported){
  const verified=await timeline(game);
  if(token!==request)return;
  external=imported;line=verified;tape=game;
  $('match').textContent=(external?'Local recording':batchTitle())+' · '+tape.id+' · Seed '+tape.config.seed;
  $('perspective').replaceChildren(new Option('All information','all'),...Array.from({length:tape.config.players},(_,i)=>new Option('Player '+(i+1)+' view',i)));
  $('jump').replaceChildren(new Option('Setup','0'),...line.turns.map(t=>new Option('R'+t.round+' · P'+(t.seat+1)+' · #'+t.at,t.at)));
  $('step').max=$('seek').max=line.count;
  $('dash').hidden=true;$('viewer').hidden=false;
  setMessage('');seek(at);window.scrollTo(0,0);
}
let shownHand='';
const cardList=ids=>ids.map(id=>cards[id]?.name).filter(Boolean).join(', ')||'—';
function seek(value){
  n=Math.min(line.count,Math.max(0,Math.trunc(value)||0));
  const selected=$('perspective').value,seat=selected==='all'?null:Number(selected);
  const {state:s,actor,view,hand,title,reason,previous,next,legal,before}=inspect(line,n,seat);
  const event=line.events[n-1];
  $('seek').value=$('step').value=n;
  $('previous').disabled=n===0;$('next').disabled=n===line.count;
  $('jump').value=String(line.turns.findLast(t=>t.at<=n)?.at||0);
  $('turn').textContent=s.winner!==null?'Player '+(s.winner+1)+' wins':event?.round?'Round '+event.round+' · P'+(actor+1):'Setup';
  $('position').textContent='Action '+n+' / '+line.count;
  mapMarkup(s,before,actor,seat===null,undefined,$('field'));
  $('scores').innerHTML=s.players.map((q,i)=>`<button data-seat="${i}" style="--seat:${colors[i]}" class="${view===i?'active':''}"><span><b>P${i+1}</b>${esc(label(q.bot))}</span><span>${q.treasure} treasure · ${q.bank} / ${s.config.goal}</span></button>`).join('');
  const turns=line.turns.filter(t=>t.at<=n);
  const points=turns.concat({points:s.players.map(p=>p.bank),at:n});
  const x=t=>t.at/Math.max(1,line.count)*400;
  $('track').innerHTML='<svg viewBox="0 0 400 60" role="img" aria-label="Standing through the current action">'+s.players.map((_,i)=>
    `<polyline fill="none" stroke="${colors[i]}" stroke-width="2" points="${points.map(t=>x(t)+','+(57-Math.min(55,t.points[i]*50/s.config.goal))).join(' ')}"/>`).join('')+'</svg>';
  $('actor').textContent='Player '+(actor+1)+' · '+label(s.players[actor].bot);
  $('action').textContent=title;
  $('now').textContent='P'+(actor+1)+' · '+title;
  $('change').innerHTML=['Energy','Power','Health','Speed','Treasure','Standing'].map((key,i)=>`<div><small>${key}</small>${previous[i]===next[i]?next[i]:previous[i]+' → <span class="value">'+next[i]+'</span>'}</div>`).join('');
  $('why').textContent=reason||(!n?'Dice rolls · '+s.setup.rolls.map((r,i)=>'P'+(i+1)+' '+r.join('/')).join(' · '):'');
  $('why').hidden=!$('why').textContent;
  $('legal').hidden=!legal.length;
  $('legal').querySelector('summary').textContent='Legal options before action ('+legal.length+')';
  $('legal').querySelector('ul').innerHTML=legal.map(v=>'<li>'+esc(v)+'</li>').join('');
  $('log').innerHTML=line.events.slice(Math.max(0,n-4),n).reverse().map((e,i)=>
    `<button class="logline" data-jump="${n-i}"><b style="color:${colors[e.seat]}">#${n-i} P${e.seat+1}</b> ${esc(eventLabel(e,seat))}</button>`).join('')||'<p>Step forward to reveal the first decision.</p>';
  $('handTitle').textContent='P'+(view+1)+' · Hand after action'+(seat===null?' · All information':'');
  if(shownHand!==JSON.stringify(hand)){
    shownHand=JSON.stringify(hand);
    $('hand').innerHTML=hand.map((id,i)=>`<div class="mini"><b>${cards[id].name}</b>${cardArtwork(id+i,cardArtType(cards[id]))}<span>${describeCard(cards[id]).join(' ')}</span></div>`).join('')||'No cards in hand.';
  }
  const expanded=[...$('zones').querySelectorAll('details[open]')].map(el=>el.dataset.owner);
  $('zones').innerHTML=s.players.map((q,i)=>{
    const full=seat===null;
    if(!full&&i!==view)return '';
    return `<details data-owner="${i}" ${expanded.includes(String(i))?'open':''}><summary>P${i+1} · ${q.hand.length} hand / ${q.deck.length} deck / ${q.discard.length} discard</summary>
      ${full?'Hand · '+cardList(q.hand)+'<br>Next draw first · '+cardList([...q.deck].reverse()):'Deck contents · '+cardList([...q.deck].sort())}
      <br>Discard · ${cardList(q.discard)}
      ${i===s.active&&s.turn.preserved?.length?'<br>Preserved · '+cardList(s.turn.preserved):''}
      ${i===s.active&&s.effectChoice?.peek?'<br>Prophecy · '+cardList(s.effectChoice.peek):''}</details>`;
  }).join('');
  const offers={Marketplace:cardList(s.market.offers),Commissions:s.commissions.offers.filter(k=>!s.turn.commission.claimed.includes(k)).map(k=>commissions[k].name).join(', ')||'—'};
  for(const [key,title] of Object.entries(pileLabels))offers[title]=cardList(resourceRow(s,key));
  s.players.forEach((q,i)=>{if(q.Weapon||q.Armor)offers['P'+(i+1)+' equipment']=cardList([q.Weapon,q.Armor]);});
  $('offers').innerHTML=Object.entries(offers).map(([k,v])=>'<div><small>'+k+'</small>'+v+'</div>').join('');
  if(!external&&(!timer||n===line.count||n%5===0))history.replaceState({},'',link(tape.id,n));
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  const d=button.dataset;
  if(d.size||d.set){size=Number(d.size)||size;dataset=d.set||dataset;navigate();}
  if(d.tab){tab=d.tab;$('query').value='';history.replaceState({},'',link());resetRows();showRows().catch(fail);}
  if(d.sort){direction=sort===d.sort?-direction:d.sort==='name'||d.sort==='id'?1:-1;sort=d.sort;page=0;showRows().catch(fail);}
  if(d.game)navigate(d.game,+d.at||0);
  if(d.jump){pause();seek(+d.jump);}
  if(d.seat){$('perspective').value=d.seat;seek(n);}
});
for(const id of ['strategy','query'])$(id).oninput=()=>{page=0;showRows().catch(fail);};
$('prevPage').onclick=()=>{page--;showRows();};$('nextPage').onclick=()=>{page++;showRows();};
$('back').onclick=()=>navigate();
$('seek').oninput=$('step').onchange=e=>{pause();seek(+e.target.value);};
$('jump').onchange=e=>{pause();seek(+e.target.value);};
$('perspective').onchange=()=>seek(n);
$('previous').onclick=()=>{pause();seek(n-1);};$('next').onclick=()=>{pause();seek(n+1);};
$('play').onclick=playback;
$('rate').onchange=()=>{if(timer){pause();playback();}};
document.addEventListener('keydown',e=>{
  if($('viewer').hidden||['INPUT','SELECT','BUTTON','SUMMARY'].includes(e.target.tagName))return;
  if(['ArrowRight','ArrowLeft',' '].includes(e.key)){
    e.preventDefault();
    if(e.key===' ')playback();else{pause();seek(n+(e.key==='ArrowRight'?1:-1));}
  }
});
$('import').onclick=()=>$('file').click();
$('file').onchange=async()=>{
  const file=$('file').files[0];if(!file)return;
  pause();setMessage('Checking the recording…');const token=++request;
  try{await openTape(await read(file),0,token,true);}
  catch(e){if(token===request)fail(e);}
  $('file').value='';
};
$('openBatch').onclick=()=>{
  $('batchHelp').hidden=false;
  $('batchHelp').open=!$('batchHelp').open;
};
$('browse').onclick=()=>$('batch').click();
$('batch').onchange=async()=>{
  const files=Array.from($('batch').files);
  const file=part=>files.find(f=>f.name===part+'.json.gz');
  try{
    if(!file('statistics')||!file('replays'))throw Error('Select both files together.');
    const [stats,tapes]=await Promise.all(['statistics','replays'].map(key=>read(file(key))));
    if(!Array.isArray(stats)||!stats.length||stats.length!==tapes.length)throw Error('Mismatched results.');
    // Only accept the simple labels and numeric summaries written by the runner.
    const valid=v=>typeof v==='number'&&Number.isFinite(v);
    for(const [i,g] of stats.entries()){
      if(g.id!==tapes[i].id||!/^[-\w]+$/.test(g.id)||!g.turns.length||
         !g.players.every(p=>/^[a-zA-Z0-9 /_-]+$/.test(p.bot)&&valid(p.standing)&&valid(p.peakDeficit)&&valid(p.longestTravelRun))||
         !g.turns.every(t=>valid(t.plays)&&valid(t.standing)&&valid(t.round)&&valid(t.start))||
         ![g.seed,g.rounds,g.actions,g.leadChanges].every(valid))throw Error('Unexpected simulation data.');
    }
    batches.set('local/statistics',stats);batches.set('local/replays',tapes);
    document.querySelector('[data-set=local]').hidden=false;
    $('batchHelp').hidden=true;$('batchHelp').open=false;
    $('query').value='';$('strategy').value='';
    dataset='local';tab='games';size=stats[0].players.length;navigate();
  }catch(error){setMessage('Could not open batch. '+error.message);}
  $('batch').value='';
};
window.addEventListener('popstate',load);
load();
