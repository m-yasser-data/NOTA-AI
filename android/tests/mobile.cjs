'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
let handler,msg,heard,read;
const ctx={window:{addEventListener:(k,f)=>handler=f},navigator:{},document:{addEventListener(){}},Blob,btoa};
const mobile=vm.runInNewContext(fs.readFileSync('dist/mobile.js','utf8')+';mobile',ctx);
const port={postMessage:s=>msg=JSON.parse(s)};
handler({data:'nota-mobile',source:{},ports:[port]});assert(!port.onmessage);
handler({data:'nota-mobile',source:null,ports:[port]});
const event=(type,text)=>port.onmessage({data:JSON.stringify({type,text})});
(async()=>{
 const s='نوتة'.repeat(27000);mobile.download('nota.txt',s,'text/plain');assert.equal(msg.type,'begin');
 let data=[];
 for(let i=0;i<10;i++){await event('next',String(i));if(msg.type==='end')break;data.push(Buffer.from(msg.text,'base64'))}
 assert.equal(msg.type,'end');assert.equal(Buffer.concat(data).toString(),s);
 await event('clear','');mobile.listen('ar-EG',s=>heard=s);await event('heard','نوتة');assert.equal(heard,'نوتة');
 mobile.speak('مرحبا','ar-EG',1,false,v=>read=v);assert(!msg.remote);await event('done',msg.id);assert(read);
 await ctx.navigator.share({text:'مثال'});assert.equal(msg.type,'share');console.log('PASS mobile bridge, transfer, voice and share');
})().catch(e=>{console.error(e);process.exitCode=1})
