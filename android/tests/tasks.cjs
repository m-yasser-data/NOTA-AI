'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const strokes={},uid=()=>Math.random().toString(36).slice(2),db={notes:[]};
eval(fs.readFileSync('dist/local.js','utf8')+'\nverify(taskKit,mirrorTask,setDone)');
function verify(k,mirror,done){
 const product={qty:2,price:50,store:1,url:'https://www.noon.com/egypt-ar/'};
 assert.deepEqual(k.fields({buy:product}).buy,{qty:2,price:50});
 assert.deepEqual(k.buy({qty:1,price:0}),{qty:1,price:0});
 assert.equal(k.buy({...product,qty:0}),undefined);
 assert.equal(k.buy({...product,store:0}).store,undefined);
 assert.equal(k.buy({...product,url:'https://noon.com.example.org/'}).url,undefined);
 const n=k.parse('مراجعة الميزانية بكرة ٩:٠٠ عاجل #شغل','2026-12-31T12:00:00');
 assert.deepEqual(n,{text:'مراجعة الميزانية',due:'2027-01-01',at:'09:00',priority:1,labels:['شغل'],alert:true});
 const t={...k.parse('الفاتورة كل شهر 2028-01-31 p2'),id:uid(),steps:[{text:'راجع',done:true}]};
 done(t,true);mirror({id:'note'},t);
 assert.equal(t.due,'2028-02-29');assert(!t.done);assert.equal(t.log.length,1);assert(!t.steps[0].done);
 done(t,true);mirror({id:'note'},t);assert.equal(t.due,'2028-03-31');
 assert.equal(k.nextDate({repeat:'work',due:'2026-12-17'}),'2026-12-20');
 assert.equal(k.nextDate({repeat:'weekly',due:'2026-12-31'}),'2027-01-07');
 assert.deepEqual(k.fields({priority:666,due:'2027-02-29',repeat:'daily',at:'33:44'}),{});
 console.log('PASS Arabic quick entry, local time, recurring month end, workdays, completion log and task validation.')
}
