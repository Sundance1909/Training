const assert = require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8');
const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
class El {
 constructor(tag){this.tag=tag;this.children=[];this.style={};this.attrs={};this.dataset={};this.value='';this.classList={add(){},remove(){}};this.nodeType=1;}
 setAttribute(k,v){this.attrs[k]=v;if(k==='value')this.value=v;if(k==='disabled')this.disabled=true;}
 append(...xs){this.children.push(...xs);}
 replaceChildren(...xs){this.children=xs;}
 addEventListener(k,f){this['on'+k]=f;}
 remove(){}
 showModal(){this.open=true;}
 close(){this.open=false;}
}
function boot(initial){
 const ids=new Map(),el=id=>{if(!ids.has(id))ids.set(id,new El(id));return ids.get(id)};
 const nav=['today','history','plan'].map(t=>{const e=new El('button');e.dataset.tab=t;return e});
 const document={getElementById:el,createElement:t=>new El(t),createTextNode:t=>({nodeType:3,textContent:t}),querySelectorAll:()=>nav,body:new El('body')};
 const localStorage={data:initial?JSON.stringify(initial):null,getItem(){return this.data},setItem(k,v){assert.equal(k,'peter-gym-v1');this.data=v}};
 const ctx={document,localStorage,window:{scrollY:0,scrollTo(){},addEventListener(){}},navigator:{},setInterval:()=>1,clearInterval(){},setTimeout:()=>1,confirm:()=>true,alert:m=>{throw Error(m)},console};
 vm.createContext(ctx);
 vm.runInContext(script.replace(/\}\)\(\);\s*$/, 'globalThis.api={state:()=>S,plan,sessionItems,openCardio,openExtra,removeExtra,changeSets,nextWeight,changeWeight,tapSet,openAdjust,switchTo,suggestMax,renderHistory,save};})();'),ctx);
 return {a:ctx.api,el,read:()=>JSON.parse(localStorage.data)};
}
let base=boot();let state=base.read();
state.history=[{cycle:0,week:1,day:'A',date:'2025-01-01T00:00:00.000Z',exercises:[{ex:'LP',heavy:false,reps:10,sets:2,w:100,log:[{r:10,w:100},{r:10,w:100}]}]}];
delete state.adjustments; // existing v2 data, before the previous release
delete state.extras;delete state.nextExtraId;delete state.cardio;
let b=boot(state);let a=b.a;
const originalPlan=JSON.stringify(a.state().program), originalMaxes=JSON.stringify(a.state().maxes);
assert.deepEqual(b.read().history,state.history);
let item=a.plan(1,'A')[0],w=item.w;
a.changeWeight(item,1);assert.equal(a.nextWeight(item),w+5);
a.tapSet(item,0);assert.equal(b.read().logs[0][0].w,w+5);
a.changeWeight(item,-1);a.tapSet(item,1);
assert.equal(b.read().logs[0][0].w,w+5);assert.equal(b.read().logs[0][1].w,w);
let second=a.plan(1,'A')[1];a.openAdjust(second);
b.el('adjustExercise').value='custom';b.el('adjustExercise').onchange();b.el('customExercise').value='Test machine';
b.el('adjustWeight').value='77.5';b.el('adjustForm').onsubmit({preventDefault(){}});
second=a.plan(1,'A')[1];assert.equal(second.ex,'Test machine');assert.equal(a.nextWeight(second),77.5);
a.tapSet(second,0);a.openAdjust(second);assert.equal(b.el('adjustExercise').disabled,true);
b.el('adjustWeight').value='70';b.el('adjustForm').onsubmit({preventDefault(){}});
a.tapSet(second,1);
assert.equal(b.read().logs[1][0].w,77.5);assert.equal(b.read().logs[1][1].w,70);
const resumed=boot(b.read());a=resumed.a;
assert.equal(a.plan(1,'A')[1].ex,'Test machine');
assert.equal(a.nextWeight(a.plan(1,'A')[1]),70);
assert.equal(JSON.stringify(a.state().program),originalPlan);assert.equal(JSON.stringify(a.state().maxes),originalMaxes);
resumed.el('finishBtn').onclick();
const saved=resumed.read();assert.equal(saved.history.length,2);assert.deepEqual(saved.history[0],state.history[0]);
assert.equal(saved.history[1].exercises[1].ex,'Test machine');assert.equal(saved.history[1].exercises[1].plannedEx,'LP');
assert.equal(saved.history[1].exercises[1].log[0].w,77.5);assert.equal(saved.history[1].exercises[1].log[1].w,70);
assert.deepEqual(saved.adjustments,{});assert.equal(saved.day,'B');
assert.equal(a.suggestMax('Test machine'),null);assert.equal(a.suggestMax('LP'),null);
assert.equal(JSON.stringify(saved.program),originalPlan);assert.equal(JSON.stringify(saved.maxes),originalMaxes);
a.renderHistory();
a.changeWeight(a.plan(1,'B')[0],1);a.switchTo(1,'C');assert.deepEqual(resumed.read().adjustments,{});
const legacy={...state,v:1};delete legacy.program;
const migrated=boot(legacy);assert.equal(migrated.read().v,2);assert.deepEqual(migrated.read().history,state.history);
console.log('PASS: old storage and history, quick adjustments, actual set data, replacement, reload, next session, no plan mutation, max suggestions, v1 migration');

const ev={preventDefault(){}};
let c=boot(saved);let ca=c.a;
assert.equal(c.el('finishBtn').disabled,true);
assert.equal(c.el('app').children[1].attrs['aria-label'],'Cardio');
ca.openCardio('elliptical');
assert.equal(c.el('cardioLevelField').hidden,false);
c.el('cardioMinutes').value='0';c.el('cardioLevel').value='6';
c.el('cardioForm').onsubmit(ev);assert.equal(c.read().cardio.length,0);
c.el('cardioMinutes').value='15.5';c.el('cardioForm').onsubmit(ev);
assert.deepEqual(c.read().cardio,[{type:'elliptical',minutes:15.5,level:6}]);
assert.equal(c.el('finishBtn').disabled,false);
ca.openCardio('walk');assert.equal(c.el('cardioLevelField').hidden,true);
c.el('cardioMinutes').value='12';c.el('cardioForm').onsubmit(ev);
assert.deepEqual(c.read().cardio[1],{type:'walk',minutes:12});
ca.openCardio('elliptical',0);c.el('cardioLevel').value='7';c.el('cardioForm').onsubmit(ev);
assert.equal(c.read().cardio[0].level,7);
ca.openCardio('elliptical');c.el('cardioMinutes').value='4';c.el('cardioForm').onsubmit(ev);
assert.deepEqual(c.read().cardio[2],{type:'elliptical',minutes:4});
ca.openCardio('elliptical',2);c.el('cardioRemove').onclick();assert.equal(c.read().cardio.length,2);
function addExtra(name,sets,reps,weight,custom=true){
  ca.openExtra();c.el('extraExercise').value=custom?'custom':'0';c.el('extraExercise').onchange();
  c.el('extraCustom').value=name;c.el('extraSets').value=String(sets);c.el('extraReps').value=String(reps);c.el('extraWeight').value=String(weight);
  c.el('extraForm').onsubmit(ev);
}
addExtra('Test extra',2,12,15);addExtra('LP',2,10,400,false);
let ex=ca.sessionItems().filter(x=>x.extra);
assert.equal(ex.length,2);assert.equal(ex[1].ex,'LP');
ca.tapSet(ex[1],0);ca.removeExtra(ex[0]);
ex=ca.sessionItems().filter(x=>x.extra);assert.equal(ex.length,1);assert.equal(ex[0].i,'extra-2');assert.equal(c.read().logs['extra-2'][0].w,400);
ca.removeExtra(ex[0]);assert.equal(c.read().extras.length,1);
addExtra('Test bodyweight',2,10,0);
ex=ca.sessionItems().filter(x=>x.extra);assert.equal(ex[1].i,'extra-3');assert.equal(ex[1].w,0);
ca.tapSet(ex[0],1);ca.tapSet(ex[1],0);
const resumed2=boot(c.read());ca=resumed2.a;
assert.equal(resumed2.read().cardio.length,2);
assert.equal(ca.sessionItems().filter(x=>x.extra).length,2);
assert.equal(resumed2.read().logs['extra-2'][1].w,400);
resumed2.el('finishBtn').onclick();
const after=resumed2.read();const logged=after.history.at(-1);
assert.deepEqual(logged.cardio,[{type:'elliptical',minutes:15.5,level:7},{type:'walk',minutes:12}]);
assert.equal(logged.exercises.find(x=>x.extra&&x.ex==='LP').log[0].w,400);
assert.equal(logged.exercises.find(x=>x.extra&&x.ex==='Test bodyweight').log[0].w,0);
assert.deepEqual(after.extras,[]);assert.deepEqual(after.cardio,[]);assert.equal(after.day,'C');
assert.equal(ca.suggestMax('LP'),null);assert.deepEqual(after.program,saved.program);assert.deepEqual(after.maxes,saved.maxes);
assert.deepEqual(after.history.slice(0,-1),saved.history);
ca.renderHistory();
ca.openCardio('walk');resumed2.el('cardioMinutes').value='3';resumed2.el('cardioForm').onsubmit(ev);
assert.equal(resumed2.el('finishBtn').disabled,false);
ca.switchTo(2,'A');assert.deepEqual(resumed2.read().cardio,[]);assert.deepEqual(resumed2.read().extras,[]);
console.log('PASS: cardio top, durations, levels, cardio edits/removal, extra exercises, stable IDs, reload, history, reset, plan isolation and old workouts');

let d=boot(state),da=d.a;
const first=()=>da.sessionItems()[0], secondBlock=()=>da.sessionItems()[1];
const planned=first().sets, secondPlanned=secondBlock().sets;
const historyBefore=d.read().history;
const original=d.read().program;
da.tapSet(first(),0);da.tapSet(first(),1);
da.changeSets(first(),1);da.changeSets(first(),1);
assert.equal(first().sets,planned+2);assert.equal(secondBlock().sets,secondPlanned);
assert.equal(d.read().logs[0].length,2);
da.changeSets(first(),-1);assert.equal(first().sets,planned+1);
da.openAdjust(first());d.el('adjustWeight').value='25';d.el('adjustForm').onsubmit(ev);
assert.equal(first().sets,planned+1);assert.equal(da.nextWeight(first()),25);
da.tapSet(first(),planned);
da.changeSets(first(),-1);assert.equal(first().sets,planned+1); // logged bonus cannot be removed
assert.equal(d.read().logs[0][planned].w,25);
const ordinary=da.sessionItems()[1];
for(let i=0;i<ordinary.sets;i++)da.tapSet(ordinary,i);
da.changeSets(ordinary,1);da.changeWeight(ordinary,-1);da.tapSet(da.sessionItems()[1],ordinary.sets);
const baseWeight=Math.min(...d.read().logs[1].slice(0,ordinary.sets).map(x=>x.w));
da.openExtra();d.el('extraExercise').value='custom';d.el('extraExercise').onchange();d.el('extraCustom').value='Bonus';d.el('extraSets').value='1';d.el('extraReps').value='10';d.el('extraWeight').value='12';d.el('extraForm').onsubmit(ev);
let bonus=da.sessionItems().find(x=>x.extra);
da.changeSets(bonus,1);da.tapSet(da.sessionItems().find(x=>x.extra),1);
d=boot(d.read());da=d.a;
assert.equal(first().sets,planned+1);assert.equal(secondBlock().sets,secondPlanned+1);
assert.equal(da.sessionItems().find(x=>x.extra).sets,2);
assert.deepEqual(d.read().program,original);assert.deepEqual(d.read().history,historyBefore);
d.el('finishBtn').onclick();
const result=d.read(), last=result.history.at(-1);
assert.equal(last.exercises[0].sets,planned+1);assert.equal(last.exercises[0].plannedSets,planned);
assert.equal(last.exercises[0].log[planned].w,25);
assert.equal(last.exercises[1].sets,secondPlanned+1);assert.equal(da.suggestMax('LP'),baseWeight);
assert.equal(last.exercises.find(x=>x.extra).log[1].w,12);
assert.deepEqual(result.adjustments,{});assert.deepEqual(result.program,original);assert.deepEqual(result.history.slice(0,-1),historyBefore);
da.switchTo(2,'A');assert.equal(first().sets,planned);
da.changeSets(first(),1);da.changeSets(first(),-1);assert.deepEqual(d.read().adjustments,{});
da.changeSets(first(),1);da.switchTo(2,'B');assert.deepEqual(d.read().adjustments,{});
console.log('PASS: added sets, separate exercise blocks, undo only unlogged bonus, weight changes, extra exercises, reload, history, plan isolation, max suggestions and session reset');
