'use strict';
const relay=(()=>{
 const fail=(message='تعذّر التحقق من رد الخدمة.')=>{throw Error(message)};
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const modern='2026-07-28',versions=['2025-11-25','2025-06-18','2025-03-26'];
 const clientInfo={name:'NOTA AI',version:'14.0.0'};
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
   if((size+=value?.length||0)>524288)fail('رد الخادم أكبر من الحد المسموح.');
   b+=decoder.decode(value,{stream:!done});
   if(sse){
    const events=b.split(/\r?\n\r?\n/);b=done?'':events.pop();
    for(const e of events){
     const data=e.split(/\r?\n/).filter(l=>l.startsWith('data:')).map(l=>l.slice(5).replace(/^ /,'')).join('\n').trim();
     if(data){const p=JSON.parse(data);if(p?.id===id&&!p.method)return p}
    }
   }
   if(done){if(sse)fail();return JSON.parse(b)}
  }}finally{reader.cancel().catch(()=>{})}
 }
 // Lightweight validation for common JSON Schema constructs. The server still validates its full schema.
 function validate(schema,value,depth=0){
  if(!obj(schema)||depth>24)return false;
  const types=Array.isArray(schema.type)?schema.type:[schema.type];
  const matches=t=>t===undefined||t==='null'&&value===null||t==='object'&&obj(value)||t==='array'&&Array.isArray(value)||t==='integer'&&Number.isSafeInteger(value)||t==='number'&&typeof value==='number'&&Number.isFinite(value)||['string','boolean'].includes(t)&&typeof value===t;
  if(!types.some(matches))return false;
  if(Array.isArray(schema.enum)&&!schema.enum.some(x=>JSON.stringify(x)===JSON.stringify(value)))return false;
  if(Object.hasOwn(schema,'const')&&JSON.stringify(schema.const)!==JSON.stringify(value))return false;
  if(obj(value)){
   if(Array.isArray(schema.required)&&schema.required.some(k=>!Object.hasOwn(value,k)))return false;
   for(const [k,v] of Object.entries(value)){
    if(obj(schema.properties)&&Object.hasOwn(schema.properties,k)){if(!validate(schema.properties[k],v,depth+1))return false}
    else if(schema.additionalProperties===false)return false
   }
  }
  if(Array.isArray(value)&&obj(schema.items)&&!value.every(x=>validate(schema.items,x,depth+1)))return false;
  if(typeof value==='string'&&(Number.isInteger(schema.maxLength)&&[...value].length>schema.maxLength||Number.isInteger(schema.minLength)&&[...value].length<schema.minLength))return false;
  if(typeof value==='number'&&(typeof schema.minimum==='number'&&value<schema.minimum||typeof schema.maximum==='number'&&value>schema.maximum))return false;
  return true
 }
 function headerPaths(schema){
  const paths=[],names=new Set();
  const walk=(node,path,valid,depth)=>{
   if(depth>32)fail();
   if(!node||typeof node!=='object')return;
   if(Object.hasOwn(node,'x-mcp-header')){
    const name=node['x-mcp-header'];
    if(!valid||!path.length||typeof name!=='string'||!/^[!#$%&'*+.^_`|~0-9A-Za-z-]{1,96}$/.test(name)||!['integer','string','boolean'].includes(node.type)||names.has(name.toLowerCase()))fail();
    names.add(name.toLowerCase());paths.push({name,path,type:node.type})
   }
   for(const [k,v] of Object.entries(node)){
    if(k==='properties'&&obj(v)){for(const [p,x] of Object.entries(v))walk(x,[...path,p],valid,depth+1)}
    else if(k!=='x-mcp-header'&&v&&typeof v==='object')walk(v,path,false,depth+1)
   }
  };walk(schema,[],true,0);return paths
 }
 function encodeHeader(value){
  const s=String(value);
  if(s.length>4096)fail('قيمة رأس الطلب طويلة جدًا.');
  if(/^[\x20-\x7e]*$/.test(s)&&s===s.trim()&&!/^=\?base64\?.*\?=$/.test(s))return s;
  return '=?base64?'+btoa(String.fromCharCode(...new TextEncoder().encode(s)))+'?='
 }
 function customHeaders(tool,args){
  const h={};
  for(const {name,path,type} of headerPaths(tool.inputSchema)){
   let value=args;
   for(const k of path)value=obj(value)&&Object.hasOwn(value,k)?value[k]:undefined;
   if(value===null||value===undefined)continue;
   if(!validate({type},value))fail('راجع نوع القيمة في المدخلات.');
   h['Mcp-Param-'+name]=encodeHeader(value)
  }return h
 }
 function connect(raw,key,signal,mode='auto'){
  const url=endpoint(raw,key);let sid='',v='',seq=0,catalog=new Map(),rejected=0,executing=false;
  const alive=()=>signal?.throwIfAborted?.();
  function check(text){
   if(key&&text.includes(key)||sid&&text.includes(sid)||notaAssistant.containsSecret(text)||/(?:\bBearer\s+\S{8,}|(?:sk-|gsk_|AIza)[a-z0-9_-]{14,}|-----BEGIN .*PRIVATE KEY-----)/i.test(text))fail('الطلب أو الرد يحتوي على بيانات سرية.')
  }
  async function post(body,id,extra={}){
   const headers={'Content-Type':'application/json',Accept:'application/json, text/event-stream'};
   if(key)headers.Authorization='Bearer '+key;
   if(v)headers['MCP-Protocol-Version']=v;
   if(sid)headers['Mcp-Session-Id']=sid;
   if(v===modern&&body.method){
    body.params={...body.params,_meta:{'io.modelcontextprotocol/protocolVersion':modern,'io.modelcontextprotocol/clientInfo':clientInfo,'io.modelcontextprotocol/clientCapabilities':{}}};
    headers['Mcp-Method']=body.method;if(body.method==='tools/call')headers['Mcp-Name']=encodeHeader(body.params.name);
    Object.assign(headers,extra)
   }
   const data=JSON.stringify(body);check(data);alive();
   if(new TextEncoder().encode(data).length>524288)fail('حجم الطلب أكبر من الحد المسموح.');
   const r=await fetch(url,{method:'POST',body:data,headers,signal,cache:'no-store',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
   if(!r.ok){
    const msg={401:'الخادم طلب تفويضًا صالحًا. راجع رمز الوصول الخاص به أو إعداد OAuth لديه.',403:'الخادم رفض الوصول أو مصدر NOTA.',404:'لم يتم العثور على المسار أو انتهت جلسة MCP. أعد الاكتشاف يدويًا.',429:'الخادم حدّد معدل الطلبات. حاول لاحقًا.'};
    const e=Error(msg[r.status]||'الخادم رجّع خطأ HTTP '+r.status+'.');e.status=r.status;throw e
   }
   if(id===null){if(r.status!==202)fail();return}
   if(body.method==='initialize'){
    sid=r.headers.get('Mcp-Session-Id')||'';
    if(sid&&!/^[!-~]{1,1024}$/.test(sid))fail()
   }
   const p=await read(r,id);alive();
   if(id===undefined)return p;
   if(p?.id!==id||p.jsonrpc!=='2.0')fail();
   if(p.error){const e=Error('الخادم رفض طلب MCP.');e.rpcCode=Number(p.error.code);throw e}
   if(!obj(p.result))fail();
   return p.result
  }
  const rpc=(method,params,extra)=>{const id=++seq;return post({jsonrpc:'2.0',method,params,id},id,extra)};
  async function legacy(){
   sid='';v='';
   const hello=await rpc('initialize',{protocolVersion:versions[0],clientInfo,capabilities:{}});
   v=hello.protocolVersion;if(!versions.includes(v)||!obj(hello.capabilities?.tools))fail('الخادم لا يدعم إصدار MCP المتوافق أو لا يعلن أدوات.');
   await post({jsonrpc:'2.0',method:'notifications/initialized'},null)
  }
  async function list(){
   catalog=new Map();rejected=0;
   let first;
   if(mode==='legacy')await legacy();
   else{
    v=modern;sid='';
    try{first=await rpc('tools/list',{})}
    catch(e){
     alive();
     // Discovery only: never retry a tool invocation or downgrade on auth failure.
     if(mode!=='auto'||!(e instanceof TypeError||[400,404,405].includes(e.status)||[-32022,-32601,-32000,-32600].includes(e.rpcCode)))throw e;
     await legacy()
    }
   }
   let cursor;const seenNames=new Set(),seenCursors=new Set(),tools=[];
   for(let i=0;i<8;i++){
    const page=i===0&&first?first:await rpc('tools/list',cursor?{cursor}:{});
    if(!Array.isArray(page.tools))fail();
    for(const t of page.tools){
     if(typeof t?.name!=='string'||!/^[a-z0-9_.-]{1,128}$/i.test(t.name)||!obj(t.inputSchema)||seenNames.has(t.name))fail();
     check(JSON.stringify(t));seenNames.add(t.name);if(seenNames.size>200)fail();
     if(v===modern)try{headerPaths(t.inputSchema)}catch{rejected++;continue}
     tools.push(t)
    }
    cursor=page.nextCursor;
    if(!cursor){catalog=new Map(tools.map(t=>[t.name,t]));return tools}
    if(typeof cursor!=='string'||cursor.length>4096||seenCursors.has(cursor))fail();
    seenCursors.add(cursor)
   }
   fail()
  }
  function preview(name,args){
   const tool=catalog.get(name);
   if(!tool||!obj(args))fail('اختار أداة مكتشفة واكتب كائن JSON.');
   if(!validate(tool.inputSchema,args))fail('المدخلات غير مطابقة للحقول المطلوبة أو أنواعها.');
   check(JSON.stringify(args));
   return v===modern?customHeaders(tool,args):{}
  }
  async function call(name,args){
   if(executing)fail('هناك تنفيذ جارٍ بالفعل.');
   const extra=preview(name,args);executing=true;
   try{
    const data=await rpc('tools/call',{name,arguments:args},extra);
    if(data.isError)fail('الأداة أبلغت عن خطأ. راجعها قبل إعادة المحاولة.');
    const result=data.content?.filter(x=>x?.type==='text'&&typeof x.text==='string').map(x=>x.text).join('\n')||JSON.stringify(data.structuredContent,null,2);
    if(!result)fail('النتيجة لا تحتوي على نص أو بيانات منظّمة مدعومة.');
    check(result);return result
   }finally{executing=false}
  }
  async function chat(model,messages){
   const result=(await post({model,messages,stream:false}))?.choices?.[0]?.message?.content;
   if(typeof result!=='string'||!result.trim())fail();check(result);return result
  }
  return {list,call,chat,check,preview,get protocol(){return v},get rejected(){return rejected}}
 }
 return {endpoint,connect,obj,validate}
})();
