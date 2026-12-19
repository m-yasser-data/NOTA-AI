'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto').webcrypto;
const strokes={},plain=n=>[n.title,n.body,...n.tasks.map(t=>t.text)].join('\n'),tag=()=>null,titleOf=n=>n.title,uid=()=>crypto.randomUUID().replace(/-/g,''),isStage=()=>false,clone=structuredClone;
const colors={blank:1},pics={none:1},dots=['red'],desk={on:()=>{}};
const source=['local','safe'].map(name=>fs.readFileSync('dist/'+name+'.js','utf8')).join('\n');
eval(source+';run(engine,sealedNotes,calcAgenda).catch(e=>{console.error(e);process.exit(1)})');
async function run(engine,safe,plan){
 const record={id:'abc',title:'ميزانية الرحلة',body:'نحسب التكاليف',updated:1000,created:900,status:'active',tasks:[]};
 assert(engine.score(record,'فلوس السفر')>0);assert(engine.score(record,'ميزانيه')>0);
 assert(engine.related(record,[record,{...record,id:'xyz',title:'مصاريف الفندق',body:''}]).length===1);
 assert.equal(engine.related(record,[record,{...record,id:'xyz',noMemory:true}]).length,0);
 assert.deepEqual(engine.extract('meeting\n## Action items\n- review slides\n- [x] done\n- send email'),['review slides','send email']);
 const result=plan([25,25,60].map(duration=>({chosen:true,duration})),540,635,5,[[570,600]]);
 assert.deepEqual(result.slots.map(t=>t.from),[540,600]);assert.equal(result.later.length,1);
 const x=await safe.unlock('dummy phrase',null);const data=await safe.seal(x.key,x.salt,[record]);
 assert(!data.includes(record.title));assert.notEqual(data,await safe.seal(x.key,x.salt,[record]));assert.equal((await safe.unlock('dummy phrase',data)).rows[0].title,record.title);
 await assert.rejects(safe.unlock('wrong phrase',data));let damaged=JSON.parse(data);damaged.cipher='AbaF'+damaged.cipher.slice(4);await assert.rejects(safe.unlock('dummy phrase',JSON.stringify(damaged)));
 console.log('PASS local search, memory, tasks, agenda, vault encryption and tamper rejection');
}
