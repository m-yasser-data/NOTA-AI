'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const code=fs.readFileSync('dist/vent.js','utf8');
const els=new Map(),options=[{dataset:{ventMode:'listen'},setAttribute(){}},{dataset:{ventMode:'understand'},setAttribute(){}},{dataset:{ventMode:'step'},setAttribute(){}}];
const at=id=>{if(!els.has(id))els.set(id,{value:'',checked:false,hidden:true,items:[],append(x){this.items.push(x)},replaceChildren(){this.items=[]},focus(){}});return els.get(id)};
let open,cleanup,markup,requests=[];const provider='Demo Provider';
const ctx={desk:{on:(k,f)=>open=f,at,pane:{querySelectorAll:()=>options,querySelector:()=>({})},frame:(k,body)=>{markup=body;els.clear()},button:()=>'',row:(...args)=>args.join(''),tip:x=>x,dispose:f=>cleanup=f,close(){},error:x=>assert.fail(x)},
 notaAssistant:{voiceProvider:()=>provider,containsSecret:()=>false,agentAsk:async messages=>{requests.push(messages);return 'رد طبيعي تجريبي'}},document:{createElement:()=>({})},icon:()=>'',esc:String,AbortController,setTimeout,clearTimeout};
const local=vm.runInNewContext(code+';ventLocal',ctx);
const input='أنا مضغوط من تراكم المهام';
assert.notEqual(local.reply(input,[],'listen'),local.reply(input,[],'step'));
assert.notEqual(local.reply(input,[],'listen'),local.reply(input,[{role:'user',content:input}],'listen'));
(async()=>{
 open();assert(markup.includes('لو فعّلت الاختيار'));assert(!at('ventAI').checked);
 at('thought').value=input;await at('thoughtForm').onsubmit({preventDefault(){}});assert.equal(requests.length,0);assert.equal(at('messages').items.length,2);
 at('ventAI').checked=true;at('ventAI').onchange();assert(!at('ventConsent').hidden);
 at('thought').value='نص تجريبي ثاني';await at('thoughtForm').onsubmit({preventDefault(){}});assert.equal(requests.length,1);assert(requests[0].some(t=>t.content===input));assert(requests[0].some(t=>t.content==='نص تجريبي ثاني'));
 cleanup();open();at('ventAI').checked=true;at('ventAI').onchange();at('thought').value='جلسة جديدة';await at('thoughtForm').onsubmit({preventDefault(){}});assert(!JSON.stringify(requests[1]).includes(input));cleanup();
 console.log('PASS vent modes, temporary context, local-only default, explicit AI send, session disposal')
})().catch(e=>{console.error(e);process.exit(1)})
