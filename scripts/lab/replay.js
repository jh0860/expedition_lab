import {describe} from '../../src/replay-label.js';
import {parseArgs} from 'node:util';
import {readFileSync,writeFileSync} from 'node:fs';
import {legalActions} from '../../src/game.js';
import {cards} from '../../src/content.js';
import {commissions} from '../../src/commissions.js';
import {baseline,tapesIn,readBundle} from './files.js';
import {replay} from './runner.js';

const {positionals:[id],values:opts}=parseArgs({allowPositionals:true,options:{
  dir:{type:'string',default:baseline},round:{type:'string'},seat:{type:'string'},
  action:{type:'string'},options:{type:'boolean'},export:{type:'string'},summary:{type:'boolean'}
}});
for(const key of ['seat','round','action'])if(opts[key]!==undefined&&!/^[1-9]\d*$/.test(opts[key]))throw Error('Use a positive '+key);
if(!id)throw Error('Use npm run replay -- four-1-1 [--round 2] [--seat 1] [--action 42 --options]');
const tape=id.endsWith('.json')?JSON.parse(readFileSync(id)):
  id.endsWith('.gz')?readBundle(id):tapesIn(opts.dir)(id);
if(!tape)throw Error('Unknown game '+id);
const name=id=>cards[id].name;
const seatLabel=i=>'P'+(i+1);
const lines=[],turnCounts=Array(tape.config.players).fill(0);
let start=true,matched=0;
const state=replay(tape,{
  onStart:s=>{
    lines.push(tape.id+' · Seed '+s.config.seed+' · '+s.players.map((p,i)=>seatLabel(i)+' '+p.bot).join(' · '));
    lines.push('Priority rolls '+s.setup.rolls.map((r,i)=>seatLabel(i)+' '+r.join('/')).join(', '));
  },
  onStep:(s,a,next,n)=>{
    const i=s.active,p=s.players[i],q=next.players[i],setup=!!s.setup;
    const first=start&&!setup;
    if(first)turnCounts[i]++;
    const lost=a.type==='resolveCombat'&&!next.cleared.includes(s.encounter.tile);
    start=setup||a.type==='end'||lost;
    if((opts.action&&n!==+opts.action)||(opts.seat&&i+1!==+opts.seat)||(opts.round&&(setup||s.round!==+opts.round)))return;
    matched++;
    if(first||opts.action)lines.push('\n'+(setup?'Setup':'Round '+s.round+' · personal turn '+turnCounts[i])+' · '+seatLabel(i)+' · '+p.bot+
      ' · '+p.position+' · '+p.bank+' Standing · '+p.treasure+' treasure · hand ['+p.hand.map(name).join(', ')+']');
    if(opts.summary)return;
    let line='#'+n+' '+seatLabel(i)+' '+describe(s,a);
    if(a.type==='resolveCombat')line+=lost?' (defeat)':' (victory)';
    for(const [type,taken] of Object.entries(next.resourceTaken))
      if(a.type!=='chooseHarvest'&&taken.length>s.resourceTaken[type].length)line+=' → '+name(taken.at(-1));
    if(!setup&&!start){
      for(const id of next.turn.commission.claimed)if(!s.turn.commission.claimed.includes(id))line+=' · '+commissions[id].name;
      line+=' · '+next.turn.movement+' Energy';
    }
    if(p.treasure!==q.treasure)line+=' · treasure '+p.treasure+' → '+q.treasure;
    if(p.bank!==q.bank)line+=' · Standing '+p.bank+' → '+q.bank;
    if(setup&&!next.setup)line+=' · order '+next.turnOrder.map(seatLabel).join(' → ');
    lines.push(line);
    if(tape.steps[n-1].reason)lines.push('    '+tape.steps[n-1].reason);
    if(opts.options)lines.push('    Legal choices: '+[...new Set(legalActions(s).map(option=>describe(s,option)))].join(' | '));
  }
});
if(!matched)throw Error('No steps matched the selected filters');
if(opts.export)writeFileSync(opts.export,JSON.stringify(tape,null,2),{flag:'wx'});
lines.push('\nVerified '+tape.steps.length+' actions including setup · '+(state.winner===null?tape.stop:seatLabel(state.winner)+' won in round '+state.round)+' · Standing '+state.players.map(p=>p.bank).join(' / '));
console.log(lines.join('\n'));
