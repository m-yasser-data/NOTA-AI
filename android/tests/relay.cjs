'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=name=>fs.readFileSync('dist/'+name+'.js','utf8');
const location={origin:'https://nota.test'},notaAssistant={containsSecret:t=>t.includes('demoAssistantValue')};
const calls=[],target='https://tools.test/mcp',key='sampleOpaqueValue';
const fetch=async(url,o)=>{
 const b=JSON.parse(o.body);calls.push(b.method);
 assert.equal(o.credentials,'omit');assert.equal(o.cache,'no-store');assert.equal(o.redirect,'error');assert.equal(o.referrerPolicy,'no-referrer');
 assert(!o.body.includes(key));assert(!o.body.includes('demoAssistantValue'));
 if(!b.method){assert.equal(o.headers.Authorization,'Bearer otherValue');return Response.json({choices:[{message:{content:'agent reply'}}]})}
 assert.equal(url,target);assert.equal(o.headers.Authorization,'Bearer '+key);
 const reply=result=>({jsonrpc:'2.0',id:b.id,result});
 if(b.method==='initialize')return Response.json(reply({protocolVersion:'2025-11-25',capabilities:{tools:{}}}),{headers:{'Mcp-Session-Id':'SessionDemo123'}});
 assert.equal(o.headers['Mcp-Session-Id'],'SessionDemo123');assert.equal(o.headers['MCP-Protocol-Version'],'2025-11-25');
 if(b.method==='notifications/initialized')return new Response(null,{status:202});
 if(b.method==='tools/list')return Response.json(reply({tools:[{name:'review',inputSchema:{type:'object'}}]}));
 if(b.params.name==='malformed')return Response.json({id:0,result:{}});
 if(b.params.name==='echo')return Response.json(reply({content:[{type:'text',text:key}]}));
 assert.deepEqual(b.params,{name:'review',arguments:{topic:'notes'}});
 return new Response(': keepalive\n\ndata: '+JSON.stringify(reply({content:[{type:'text',text:'done'}]}))+'\n\n',{headers:{'Content-Type':'text/event-stream'}})
};
const a=src('assistant');
const extract=(start,end)=>a.slice(a.indexOf(start),a.indexOf(end,a.indexOf(start)));
eval(src('relay')+extract('const providers=','const localTools=')+extract('function validate(','const errorText=')+extract('const encoder=','function unlock(')+';run(relay,seal,unseal).catch(e=>{console.error(e);process.exitCode=1})');
async function run(r,seal,unseal){
 const c=new AbortController();
 for(const url of ['http://test.org','https://u@host.test/','https://nota.test','https://test.org/?q=1','https://test.org/#test','https://localhost/',target+'/'+key])assert.throws(()=>r.endpoint(url,key));
 const client=r.connect(target,key,c.signal);
 const list=await client.list();assert.equal(list[0].name,'review');
 assert.deepEqual(calls,['initialize','notifications/initialized','tools/list']);
 for(const topic of [key,'demoAssistantValue','SessionDemo123'])await assert.rejects(client.call('review',{topic}));
 assert.equal(calls.length,3);assert.equal(await client.call('review',{topic:'notes'}),'done');
 await assert.rejects(client.call('malformed',{}));await assert.rejects(client.call('echo',{}));
 assert.equal(await r.connect('https://agent.test/chat/completions','otherValue',c.signal).chat('demo',[]),'agent reply');
 c.abort();await assert.rejects(client.call('review',{}));
 const config={provider:'custom',root:'https://model.test/v1',model:'demo',key},pass='sample test pass';
 const data=await seal(config,pass);assert(!data.includes(key));assert.notEqual(data,await seal(config,pass));
 assert.deepEqual(await unseal(data,pass),config);await assert.rejects(unseal(data,'wrong secret'));
 const damaged=JSON.parse(data);damaged.cipher[0]^=1;await assert.rejects(unseal(JSON.stringify(damaged),pass));
 console.log('PASS assistant encryption, MCP handshake, SSE, tool dispatch, credential isolation, cancellation, agent, tamper rejection')
}
