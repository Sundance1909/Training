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
 vm.runInContext(script.replace(/\}\)\(\);\s*$/, 'globalThis.api={state:()=>S,plan,nextWeight,changeWeight,tapSet,openAdjust,switchTo,suggestMax,renderHistory,save};})();'),ctx);
 return {a:ctx.api,el,read:()=>JSON.parse(localStorage.data)};
}
let base=boot();let state=base.read();
state.history=[{cycle:0,week:1,day:'A',date:'2025-01-01T00:00:00.000Z',exercises:[{ex:'LP',heavy:false,reps:10,sets:2,w:100,log:[{r:10,w:100},{r:10,w:100}]}]}];
delete state.adjustments; // existing v2 data, before this release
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
