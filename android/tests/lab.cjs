'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const actions=new Map(),fields={},handlers={},slots={},at=id=>fields[id]??={value:'',replaceChildren(){this.items=[]},append(x){this.items.push(x)}};
let timeout,locked=false,opened='',screen='',requests=0;
const setTimeout=(f,ms)=>{if(ms===600000)timeout=f},clearTimeout=()=>{},window={addEventListener(){}},document={addEventListener(){},createElement(){return {}}};
const btn=(fn,label)=>{actions.set(label,fn);return label};
const desk={at,on:(k,f)=>handlers[k]=f,dispose:()=>{},pane:{open:true,dataset:{mode:'lab'},querySelectorAll:()=>[{value:'0'}]},frame:(k,b,back,title)=>{screen=b},button:btn,tile:btn,tip:x=>x,row:(...x)=>x.join(''),active:()=>db.notes,close(){},error:e=>assert.fail(e)};
const isStage=()=>false,strokes={},tag=()=>null,uid=()=>crypto.randomUUID(),plain=n=>n.body,titleOf=n=>n.title,icon=()=>'',esc=String,editor={open:false},failed=false,arNum=String,toast=()=>{},fresh=()=>({id:uid(),tasks:[]}),save=()=>{},render=()=>{},openEditor=id=>opened=id;
const db={notes:[{title:'meeting',id:'m',status:'active',tasks:[],body:'[ ] جهز التقرير'},{title:'hidden',status:'active',tasks:[],body:'hidden',noMemory:true}]};
const notaAssistant={lock:()=>locked=true,containsSecret:()=>false,voiceProvider:()=>'Demo',agentAsk:async messages=>{requests++;assert(!JSON.stringify(messages).includes('hidden'));return 'result'}};
const click=label=>{assert(screen.includes(label),screen);actions.get(label)()};
eval(['local','lab'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n'));
handlers.lab();click('تجميع ذكي');assert.equal(at('matchLab').items.length,1);at('matchLab').items[0].onclick();click('تجميع محلي');click('حفظ كملاحظة');
assert.equal(opened,db.notes[0].id);assert.deepEqual(db.notes[0].refs,['m']);assert.equal(db.notes[0].tasks.length,1);assert.equal(requests,0);
handlers.lab();click('إضافة وكيلك الشخصي');at('agentType').selectedIndex=0;at('agentName').value='مساعد';at('instructions').value='اختصر';click('إضافة للجلسة');click('تشغيل مساعد');
at('promptLab').value='راجع';click('معاينة قبل الإرسال');assert.equal(requests,0);click('موافق على الإرسال');assert.equal(requests,1);
setImmediate(()=>{assert(screen.includes('حفظ كملاحظة'));assert.equal(db.notes.length,3);timeout();assert(locked);handlers.lab();assert(!screen.includes('تشغيل مساعد'));console.log('PASS local workflow, excluded sources, linked note, task creation, agent approval and idle lock')})
