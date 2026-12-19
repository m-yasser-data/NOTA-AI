'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync('dist/'+name,'utf8');
const html=read('index.html'), app=read('app.js'), task=read('tasks.js');
assert.equal((html.match(/data-action="home"/g)||[]).length,2);
assert(app.includes("clearTimeout(searchDelay);navigate('all')"));
for(const name of ['nota-paper.webp','nota-cover.webp','home.css']){
 assert(read('sw.js').includes('./'+name));assert(fs.statSync('dist/'+name).size>0)
}
let nodes={}, handlers={};
const $=s=>nodes[s]??={}, today='2026-12-20', item={id:'a',text:'عمل',due:today};
const db={notes:[{status:'active',tasks:[item,{...item,id:'b',done:true},{...item,id:'c',due:'2026-12-21'}]},{status:'active',planDay:today,tasks:[item,{id:'z',text:'القراءة'}]},{status:'archive',tasks:[{...item,id:'x'}]}]};
const ctx={db,dayKey:()=>today,desk:{on:(k,f)=>handlers[k]=f},taskKit:{},document:{addEventListener(){}},window:{},setInterval(){},$,arNum:String};
vm.runInNewContext(task,ctx);
assert.equal(nodes['#todayCount'].textContent,'2');
assert(nodes['#greeting'].textContent);assert.equal(nodes['#homeDate'].dateTime,today);
item.done=true;ctx.window.refreshTaskAlerts();assert.equal(nodes['#todayCount'].textContent,'1');
assert.equal(typeof handlers.todayHub,'function');
console.log('PASS home logos, local illustration assets, greeting, date and deduplicated open tasks');
