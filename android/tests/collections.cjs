'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync('dist/collections.js','utf8'),day='2026-12-19',elements=new Map();
const env={page:'plan',stages:{consider:{symbol:'idea'},plan:{symbol:'flag'},achieved:{symbol:'trophy'}},isStage:s=>['consider','plan','achieved'].includes(s),dayKey:()=>day,esc:s=>String(s).replaceAll('<','&lt;'),icon:n=>n,arNum:String,$:id=>{if(!elements.has(id))elements.set(id,{});return elements.get(id)}};
const c=vm.runInNewContext(code+';collections',env);
const plan={goal:'plan',tag:'work',pin:true,due:'2026-12-18',updated:Date.UTC(2026,11,18),tasks:[{text:'first',done:true},{text:'second',done:false}]};
const goal={goal:'achieved',tag:'work',due:'2026-12-01',updated:Date.UTC(2026,10,18),achievedAt:Date.UTC(2026,10,18),tasks:[{text:'done',done:true}]};
const s=c.stats([plan,goal],day);
assert.equal(s.total,2);assert.equal(s.done,2);assert.equal(s.steps,3);assert.equal(s.late,1);assert.equal(s.tagged,1);assert.equal(c.monthGroups([plan,goal]).length,2);
assert(c.goalHero('plan',[plan]).includes('50%'));assert(c.cardDetail(plan).includes('second'));assert(c.cardDetail(plan).includes('data-action="stageNext"'));
env.page='achieved';assert(c.cardDetail(goal).includes('حقّقتها'));env.page='archive';assert(c.cardDetail(plan).includes('data-action="archive"'));
env.db={notes:[{...plan,status:'active',fav:true},{...goal,status:'archive',fav:true}]};
env.page='favorite';c.render(false);assert(elements.get('#collectionSpace').innerHTML.includes('مختاراتك'));assert(!elements.get('#sectionReturn').hidden);
env.page='archive';c.render(false);assert(elements.get('#collectionSpace').innerHTML.includes('محفوظاتك'));c.render(true);assert(elements.get('#collectionSpace').hidden);
for(const file of ['desk','assistant','services']){
 const text=fs.readFileSync('dist/'+file+'.js','utf8');assert(text.includes('a-backbar'));assert(text.indexOf('a-backbar')>text.indexOf('a-page'))
}
assert(fs.readFileSync('dist/index.html','utf8').includes('class="brandName" dir="ltr">NOTA <span class="d-ai">AI</span>'));
console.log('PASS collection counts, archive grouping and restore action, distinct goal progress and stages, bottom navigation and left-to-right brand')
