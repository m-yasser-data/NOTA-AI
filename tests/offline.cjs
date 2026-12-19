'use strict';
const vm = require('node:vm');
const fs = require('node:fs');
const assert = require('node:assert/strict');
const scope = new URL('https://nota.test/app/');
const hooks = {}, saved = new Map();
const key = input => new URL(input.url || input, scope).pathname;
let offline = false;
const cache = {
  put: async (entry, response) => saved.set(key(entry), response),
  match: async request => saved.get(key(request))?.clone()
};
const worker = {
  self: {
    registration: {scope: scope.href},location:scope,clients:{claim:async()=>{}},
    skipWaiting:async()=>{},addEventListener:(name,handler)=>hooks[name]=handler
  },
  caches: {...cache,open:async()=>cache,keys:async()=>[]}, URL,Response,
  fetch:async input=>{
    if(offline)throw Error('offline');
    const file=key(input).replace(/^\/app\//,'')||'index.html';
    return new Response(fs.readFileSync('dist/'+file))
  }
};
vm.runInNewContext(fs.readFileSync('dist/sw.js','utf8'),worker);
async function run(){
  let pending;
  for(const action of ['install','activate']){
    hooks[action]({waitUntil:p=>pending=p});await pending
  }
  offline=true;
  const load=(path,method='GET')=>{
    let result;
    hooks.fetch({request:new Request(new URL(path,scope),{method}),respondWith:p=>result=p});
    return result
  };
  const html=await (await load('./?offline')).text();
  assert(html.includes('NOTA AI'));
  const files=Array.from(html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g),m=>m[1]);
  assert(files.length>14);
  for(const entry of [...files,'./memory-worker.js']){
    const response=await load(entry);
    assert(response?.ok,entry);
    assert.deepEqual(Buffer.from(await response.arrayBuffer()),fs.readFileSync('dist/'+entry))
  }
  assert.equal(load('https://www.googleapis.com/drive/v3/files'),undefined);
  assert.equal(load('https://example.net/api','POST'),undefined);
  assert.equal(load('./private-notes.json'),undefined);
  console.log('PASS offline shell and '+files.length+' local resources plus worker. No network response cached for external API requests.');
}
run().catch(e=>{console.error(e);process.exit(1)});
function testMemory(){
 let result;
 const env=vm.createContext({
  self:{postMessage:r=>result=r},
  importScripts:path=>vm.runInContext(fs.readFileSync('dist/'+path,'utf8'),env)
 });
 vm.runInContext(fs.readFileSync('dist/memory-worker.js','utf8'),env);
 const focus={id:'focus',status:'active',title:'ميزانية الرحلة',body:'',tasks:[]};
 const items=Array.from({length:500},(_,i)=>({...focus,id:'n'+i,title:'عناصر مختلفة '+i}));
 items.push({...focus,id:'wanted',title:'مصاريف الفندق'}, {...focus,id:'ignored',noMemory:true});
 env.self.onmessage({data:{focus,items,tags:[],phases:[]}});
 assert.equal(result.length,1);
 assert.equal(result[0].id,'wanted');
 console.log('PASS local memory worker with 502 entries, including excluded notes.')
}
testMemory();
