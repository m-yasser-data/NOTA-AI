'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const src=name=>fs.readFileSync('dist/'+name+'.js','utf8');
const location={origin:'https://nota.test'},notaAssistant={containsSecret:t=>t.includes('demoAssistantValue')};
const calls=[],target='https://tools.test/mcp',key='sampleOpaqueValue';
const modernCalls=[];
const fetch=async(url,o)=>{
 const b=JSON.parse(o.body);
 if(url==='https://modern.test/mcp'||url==='https://fallback.test/mcp'||url==='https://denied.test/mcp'){
  modernCalls.push({url,method:b.method,params:b.params,headers:o.headers});
  assert.equal(o.credentials,'omit');assert.equal(o.redirect,'error');assert(!o.body.includes(key));
  if(url==='https://denied.test/mcp')return new Response(null,{status:401});
  if(url==='https://fallback.test/mcp'&&o.headers['MCP-Protocol-Version']==='2026-07-28')return new Response(null,{status:400});
  const reply=result=>Response.json({jsonrpc:'2.0',id:b.id,result});
  if(url==='https://fallback.test/mcp'){
   if(b.method==='initialize')return reply({protocolVersion:'2025-06-18',capabilities:{tools:{}}});
   if(b.method==='notifications/initialized')return new Response(null,{status:202});
   return reply({tools:[{name:'legacy',inputSchema:{type:'object'}}]})
  }
  assert.equal(o.headers['MCP-Protocol-Version'],'2026-07-28');assert.equal(o.headers['Mcp-Method'],b.method);
  assert.equal(b.params._meta['io.modelcontextprotocol/protocolVersion'],'2026-07-28');assert.equal(b.params._meta['io.modelcontextprotocol/clientInfo'].name,'NOTA AI');assert(!o.headers['Mcp-Session-Id']);
  if(b.method==='tools/list'){
   if(!b.params.cursor)return reply({tools:[{name:'look',inputSchema:{type:'object',required:['region'],properties:{region:{type:'string','x-mcp-header':'Region'},limit:{type:'integer'}}}},{name:'invalid',inputSchema:{type:'object',properties:{secret:{type:'number','x-mcp-header':'Secret'}}}}],nextCursor:'next'});
   assert.equal(b.params.cursor,'next');return reply({tools:[{name:'other',inputSchema:{type:'object'}}]})
  }
  assert.equal(b.method,'tools/call');assert.equal(o.headers['Mcp-Name'],'look');assert.equal(o.headers['Mcp-Param-Region'],'=?base64?'+Buffer.from(b.params.arguments.region).toString('base64')+'?=');
  if(b.params.arguments.limit===7)return new Response(null,{status:429});
  return reply({structuredContent:{ok:true}})
 }
 calls.push(b.method);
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
 if(b.params.name==='review'&&b.params.arguments.topic==='echo')return Response.json(reply({content:[{type:'text',text:key}]}));
 assert.deepEqual(b.params,{name:'review',arguments:{topic:'notes'}});
 return new Response(': keepalive\n\ndata: '+JSON.stringify(reply({content:[{type:'text',text:'done'}]}))+'\n\n',{headers:{'Content-Type':'text/event-stream'}})
};
const a=src('assistant');
const extract=(start,end)=>a.slice(a.indexOf(start),a.indexOf(end,a.indexOf(start)));
eval(src('relay')+extract('const providers=','const localTools=')+extract('function validate(','const errorText=')+extract('const encoder=','function unlock(')+';run(relay,seal,unseal).catch(e=>{console.error(e);process.exitCode=1})');
async function run(r,seal,unseal){
 const c=new AbortController();
 for(const url of ['http://test.org','https://u@host.test/','https://nota.test','https://test.org/?q=1','https://test.org/#test','https://localhost/',target+'/'+key])assert.throws(()=>r.endpoint(url,key));
 const client=r.connect(target,key,c.signal,'legacy');
 const list=await client.list();assert.equal(list[0].name,'review');
 assert.deepEqual(calls,['initialize','notifications/initialized','tools/list']);
 for(const topic of [key,'demoAssistantValue','SessionDemo123'])await assert.rejects(client.call('review',{topic}));
 assert.equal(calls.length,3);assert.equal(await client.call('review',{topic:'notes'}),'done');
 await assert.rejects(client.call('malformed',{}));await assert.rejects(client.call('review',{topic:'echo'}));
 assert.equal(await r.connect('https://agent.test/chat/completions','otherValue',c.signal).chat('demo',[]),'agent reply');
 c.abort();await assert.rejects(client.call('review',{}));
 const modernClient=r.connect('https://modern.test/mcp',key,new AbortController().signal);
 const items=await modernClient.list();assert.equal(modernClient.protocol,'2026-07-28');assert.equal(modernClient.rejected,1);assert.deepEqual(items.map(t=>t.name),['look','other']);
 const count=modernCalls.length;
 for(const args of [{},{region:7},{region:'Cairo',limit:1.5},{region:key}]){
  await assert.rejects(modernClient.call('look',args))
 }
 await assert.rejects(modernClient.call('invalid',{}));assert.equal(modernCalls.length,count);
 assert.equal(modernClient.preview('look',{region:'مصر'})['Mcp-Param-Region'],'=?base64?'+Buffer.from('مصر').toString('base64')+'?=');
 assert.equal(JSON.parse(await modernClient.call('look',{region:'مصر',limit:2})).ok,true);
 const before=modernCalls.length;await assert.rejects(modernClient.call('look',{region:'مصر',limit:7}));assert.equal(modernCalls.length,before+1);
 const fallback=r.connect('https://fallback.test/mcp',key,new AbortController().signal);
 assert.equal((await fallback.list())[0].name,'legacy');assert.equal(fallback.protocol,'2025-06-18');
 const denied=r.connect('https://denied.test/mcp',key,new AbortController().signal);
 await assert.rejects(denied.list());assert.equal(modernCalls.filter(c=>c.url==='https://denied.test/mcp').length,1);
 const config={provider:'custom',root:'https://model.test/v1',model:'demo',key},pass='sample test pass';
 const data=await seal(config,pass);assert(!data.includes(key));assert.notEqual(data,await seal(config,pass));
 assert.deepEqual(await unseal(data,pass),config);await assert.rejects(unseal(data,'wrong secret'));
 const damaged=JSON.parse(data);damaged.cipher[0]^=1;await assert.rejects(unseal(JSON.stringify(damaged),pass));
 console.log('PASS assistant encryption, MCP legacy and modern, SSE, pagination, schema checks, header encoding, auth failure, no tool retry, credential isolation, cancellation, agent, tamper rejection')
}
