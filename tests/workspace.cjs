'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto').webcrypto;
const read=file=>fs.readFileSync('dist/'+file+'.js','utf8');
const document={addEventListener(){}},strokes={},uid=()=>crypto.randomUUID().replaceAll('-','');
const colors={blank:1},pics={none:1},dots=['blue'],isStage=()=>false,tag=()=>null,normalized=v=>v,clone=structuredClone;
const src=read('app');
const dayKey=ts=>{const d=new Date(ts);return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const data={tags:[],notes:[],version:1};
let db=clone(data);
eval(read('local').slice(read('local').indexOf('const taskKit='))+'\n'+read('work')+'\n'+src.slice(src.indexOf('function backupData('),src.indexOf("$('#importFile').onchange"))+'\ncheck(merged,backupData).catch(e=>{console.error(e);process.exit(1)})');
async function check(merge,backup){
 const note={id:'note1',parentId:'note2',title:'الاجتماع',body:'النقاط الرئيسية',status:'active',tasks:[{id:'test1',text:'تجربة',done:false,doneAt:0,due:'2028-02-29',at:'12:00',repeat:'monthly',priority:2,labels:['مشروع'],buy:{qty:2,price:50},alert:true,steps:[{text:'اتصل',done:true}]}],color:'blank',art:'none',created:1,updated:5,phase:'doing',due:'2026-12-22',refs:['note2','note2','note1','missing','<invalid>'],asTemplate:true};
 const other={...note,id:'note2',title:'المتجر',phase:'done',refs:[],asTemplate:false};
 const source={...data,app:'NOTA',notes:[note,other]};
 db=merge(source);
 const [n,m]=db.notes;
 assert.notEqual(n.id,note.id);assert.deepEqual(n.refs,[m.id]);
 assert.deepEqual(n.tasks,note.tasks);assert.equal(n.parentId,m.id);assert(n.asTemplate);assert.equal(n.phase,'doing');assert.equal(m.phase,'done');assert.equal(n.due,note.due);
 assert.equal(merge(backup()).notes.length,2);
 assert.equal(merge(source).notes.length,2);
 const restored=merge({...source,notes:[{...note,title:'إصدار قديم',phase:'<tag>',refs:null}]});
 assert.equal(restored.notes.at(-1).phase,'');assert.deepEqual(restored.notes.at(-1).refs,[]);
 console.log('PASS template flag, project phase, due dates, reference remapping, old data and repeated local import');
}
