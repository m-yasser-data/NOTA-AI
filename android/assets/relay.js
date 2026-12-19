'use strict';
const relay=(()=>{
 const fail=()=>{throw Error('تعذّر التحقق من رد الخدمة.')};
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const versions=['2025-11-25','2025-06-18','2025-03-26'];
 function endpoint(raw,key){
  const u=new URL(raw);
  if(u.protocol!=='https:'||u.origin===location.origin||u.username||u.password||/[?#]/.test(u.href)||!u.hostname.includes('.')||/^[\d.]+$|(?:^|\.)(local|localhost|internal)\.?$/.test(u.hostname)||key&&(u.href.includes(key)||!/^[!-~]{1,4096}$/.test(key)))fail();
  return u.href
 }
 async function read(r,id){
  const type=r.headers.get('content-type')?.split(';')[0].trim(),sse=type==='text/event-stream';
  if(!r.body||(!sse&&type!=='application/json'))fail();
  const reader=r.body.getReader(),decoder=new TextDecoder();let size=0,b='';
  try{for(;;){
   const {done,value}=await reader.read();
   if((size+=value?.length||0)>524288)fail();
   b+=decoder.decode(value,{stream:!done});
   if(sse){
    const events=b.split(/\r?\n\r?\n/);b=done?'':events.pop();
    for(const e of events){
     const data=e.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5)).join('\n').trim();
     if(data){const p=JSON.parse(data);if(p?.id===id&&!p.method)return p}
    }
   }
   if(done){if(sse)fail();return JSON.parse(b)}
  }}finally{reader.cancel().catch(()=>{})}
 }
 function connect(raw,key,signal){
  const url=endpoint(raw,key);let sid='',v='',seq=0;
  function check(text){
   if(key&&text.includes(key)||sid&&text.includes(sid)||notaAssistant.containsSecret(text)||/(?:\bBearer\s+\S{8,}|(?:sk-|gsk_|AIza)[a-z0-9_-]{14,}|-----BEGIN .*PRIVATE KEY-----)/i.test(text))fail()
  }
  async function post(body,id){
   const headers={'Content-Type':'application/json',Accept:'application/json, text/event-stream'};
   if(key)headers.Authorization='Bearer '+key;
   if(v)headers['MCP-Protocol-Version']=v;
   if(sid)headers['Mcp-Session-Id']=sid;
   const data=JSON.stringify(body);check(data);signal.throwIfAborted();
   const r=await fetch(url,{method:'POST',body:data,headers,signal,cache:'no-store',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
   if(!r.ok)fail();
   if(id===null){if(r.status!==202)fail();return}
   if(body.method==='initialize'){
    sid=r.headers.get('Mcp-Session-Id')||'';
    if(sid&&!/^[!-~]{1,1024}$/.test(sid))fail()
   }
   const p=await read(r,id);signal.throwIfAborted();
   if(id===undefined)return p;
   if(p?.id!==id||p.jsonrpc!=='2.0'||p.error||!obj(p.result))fail();
   return p.result
  }
  const rpc=(method,params)=>post({jsonrpc:'2.0',method,params,id:++seq},seq);
  async function list(){
   const hello=await rpc('initialize',{protocolVersion:versions[0],clientInfo:{name:'nota',version:'11'},capabilities:{}});
   v=hello.protocolVersion;if(!versions.includes(v)||!obj(hello.capabilities?.tools))fail();
   await post({jsonrpc:'2.0',method:'notifications/initialized'},null);
   const tools=[];let cursor;
   for(let i=0;i<8;i++){
    const page=await rpc('tools/list',cursor?{cursor}:{});
    if(!Array.isArray(page.tools))fail();
    for(const t of page.tools){
     if(typeof t?.name!=='string'||!/^[a-z0-9_.-]{1,128}$/i.test(t.name)||!obj(t.inputSchema)||tools.some(x=>x.name===t.name))fail();
     check(JSON.stringify(t));tools.push(t);if(tools.length>200)fail()
    }
    cursor=page.nextCursor;if(!cursor)return tools;
    if(typeof cursor!=='string')fail()
   }
   fail()
  }
  async function call(name,args){
   if(!obj(args))fail();
   const data=await rpc('tools/call',{name,arguments:args});
   if(data.isError)fail();
   const result=data.content?.filter(x=>x?.type==='text'&&typeof x.text==='string').map(x=>x.text).join('\n')||JSON.stringify(data.structuredContent,null,2);
   if(!result)fail();check(result);return result
  }
  async function chat(model,messages){
   const result=(await post({model,messages,stream:false}))?.choices?.[0]?.message?.content;
   if(typeof result!=='string'||!result.trim())fail();check(result);return result
  }
  return {list,call,chat,check}
 }
 return {endpoint,connect,obj}
})();
