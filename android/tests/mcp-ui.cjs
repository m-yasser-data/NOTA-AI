'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
let actions=new Map(),fields=new Map(),handler,screen,back,discover=0,execute=0,locked=false,cleanup,signal;
const at=id=>{if(!fields.has(id))fields.set(id,{value:''});return fields.get(id)};
const btn=(fn,label)=>{actions.set(label,fn);return label};
const tool={name:'review',description:'example',inputSchema:{type:'object',required:['text'],properties:{text:{type:'string'}}}};
const ctx={
 desk:{on:(k,f)=>{if(k==='lab')handler=f},at,dispose:f=>cleanup=f,pane:{open:true,dataset:{mode:'lab'},querySelector:()=>({value:'auto'}),querySelectorAll:()=>[]},frame:(k,body,b)=>{screen=body;back=b},button:btn,tile:btn,tip:x=>x,row:(...x)=>x.join(''),close(){},error:x=>assert.fail(x),active:()=>[]},
 window:{addEventListener(){}},document:{addEventListener(){}},icon:()=>'',esc:String,arNum:String,toast(){},AbortController,setTimeout:()=>0,clearTimeout(){},
 notaAssistant:{lock:()=>locked=true,containsSecret:()=>false,voiceProvider:()=>''},db:{notes:[]},
 relay:{endpoint:v=>v,obj:v=>v&&typeof v==='object',connect:(url,k,s,mode)=>{assert.equal(url,'https://example.test/mcp');assert.equal(mode,'auto');signal=s;return {protocol:'2026-07-28',rejected:0,list:async()=>{discover++;return [tool]},check(){},preview:(name,args)=>{assert.equal(name,'review');assert.equal(args.text,'demo');return {}},call:async(name,args)=>{assert.equal(name,'review');assert.equal(args.text,'demo');execute++;return 'result'}}}},
 engine:{extract:()=>[]}
};
vm.runInNewContext(fs.readFileSync('dist/lab.js','utf8'),ctx);
const click=label=>{assert(screen.includes(label),label);actions.get(label)()};
const settle=()=>new Promise(r=>setImmediate(r));
(async()=>{
 handler();click('ربط خادم MCP');at('mcpUrl').value='https://example.test/mcp';click('مراجعة العنوان');assert.equal(discover,0);
 click('اختبار الاتصال واكتشاف الأدوات');await settle();assert.equal(discover,1);assert.equal(execute,0);
 click('review');at('labArgs').value='{"text":"demo"}';click('معاينة الطلب');assert.equal(execute,0);
 back();assert(screen.includes('معاينة الطلب'));click('معاينة الطلب');assert.equal(execute,0);
 click('موافق على التنفيذ مرة واحدة');await settle();assert.equal(execute,1);assert(screen.includes('مراجعة النتيجة')||screen.includes('حفظ كملاحظة'));
 back();assert(screen.includes('نجح اختبار الاتصال'));assert.equal(discover,1);assert.equal(execute,1);
 click('قطع الاتصال المحلي');assert(signal.aborted);assert(screen.includes('مراجعة العنوان'));assert.equal(execute,1);
 console.log('PASS MCP UI discovery and execution separate, bottom back preserves review, disconnect cancels session')
})().catch(e=>{console.error(e);process.exit(1)})
