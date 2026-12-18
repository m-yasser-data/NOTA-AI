'use strict';
const cloud=(()=>{
 const valid=id=>typeof id==='string'&&/^[a-z0-9]{1,64}$/.test(id);
 const time=v=>Number.isSafeInteger(v)&&v>0&&v<8640000000000000?v:0;
 function clean(n){
  if(!valid(n?.id)||typeof n.title!=='string'||typeof n.body!=='string'||!Array.isArray(n.tasks)||!['active','archive','trash'].includes(n.status)||!time(n.created)||!time(n.updated))throw Error();
  const tasks=n.tasks.map(t=>{if(typeof t.text!=='string')throw Error();return {...taskKit.fields(t),id:valid(t.id)?t.id:'',text:t.text,done:!!t.done,doneAt:t.done?time(t.doneAt):0}});
  return {id:n.id,title:n.title,body:n.body,tasks,list:!!n.list||!!tasks.length,pin:!!n.pin,fav:!!n.fav,status:n.status,previous:n.previous==='archive'?'archive':'active',
   color:typeof n.color==='string'&&Object.hasOwn(colors,n.color)?n.color:'blank',art:typeof n.art==='string'&&Object.hasOwn(pics,n.art)?n.art:'none',
   tag:valid(n.tag)?n.tag:'',goal:isStage(n.goal)?n.goal:'',created:n.created,updated:n.updated,achievedAt:time(n.achievedAt),noMemory:!!n.noMemory,
   ...(valid(n.parentId)&&n.parentId!==n.id?{parentId:n.parentId}:{}),
   ...(n.phase==='doing'||n.phase==='done'?{phase:n.phase}:{}),...(n.asTemplate?{asTemplate:true}:{}),
   ...(Array.isArray(n.refs)&&n.refs.length?{refs:[...new Set(n.refs.filter(id=>valid(id)&&id!==n.id))].slice(0,100)}:{}),
   due:typeof n.due==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(n.due)?n.due:'',planDay:typeof n.planDay==='string'?n.planDay:''}
 }
 async function fingerprint(n,names){
  const data=JSON.stringify({...n,tag:names.get(n.tag)||'',updated:0});
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));
  return [...new Uint8Array(hash)].map(x=>x.toString(16).padStart(2,'0')).join('')
 }
 async function merge(local,remote,previous={}){
  if(remote?.format!=='NOTA-Drive-1'||!Array.isArray(remote.tags)||!Array.isArray(remote.notes)||!Array.isArray(remote.excluded)||!remote.excluded.every(valid))throw Error();
  const tags=clone(local.tags),mapping=new Map();
  for(const t of remote.tags){
   if(!valid(t.id)||typeof t.name!=='string'||!t.name.trim()||t.name.length>28||!Number.isInteger(t.c)||!dots[t.c]||mapping.has(t.id))throw Error();
   let known=tags.find(k=>k.id===t.id||normalized(k.name)===normalized(t.name));
   if(!known){known={id:t.id,name:t.name,c:t.c};tags.push(known)}
   mapping.set(t.id,known.id)
  }
  const names=new Map(tags.map(t=>[t.id,t.name])),excluded=new Set([...(local.excluded||[]),...remote.excluded]);
  const locals=local.notes.filter(n=>!n.sample),samples=local.notes.filter(n=>n.sample);
  const map=new Map(locals.map(n=>[n.id,clean(n)])),extras=new Map(locals.map(n=>[n.id,{links:n.links,files:n.files}])),seen=new Set();
  let downloads=0,conflicts=0,uploads=0;
  for(const incoming of remote.notes){
   const n=clean(incoming);
   if(seen.has(n.id)||samples.some(s=>s.id===n.id))throw Error();
   seen.add(n.id);n.tag=mapping.get(n.tag)||'';
   if(excluded.has(n.id))continue;
   const own=map.get(n.id);
   if(!own){map.set(n.id,n);downloads++;continue}
   const a=await fingerprint(own,names),b=await fingerprint(n,names);
   if(a===b)continue;
   const base=previous[n.id];
   if(a===base){map.set(n.id,n);downloads++}
   else if(b===base)uploads++;
   else{
    const copy={...own,id:uid(),title:'نسخة من الجهاز · '+titleOf(own),updated:Date.now()};
    extras.set(copy.id,extras.get(n.id));extras.delete(n.id);
    map.set(copy.id,copy);map.set(n.id,n);conflicts++;downloads++
   }
  }
  const retained=[];
  for(const id of excluded){
   const n=map.get(id);if(!n)continue;
   retained.push({...n,...extras.get(n.id),status:'trash'});map.delete(id)
  }
  const notes=[...map.values()],base=Object.create(null);
  for(const n of notes){
   if(!seen.has(n.id))uploads++;
   base[n.id]=await fingerprint(n,names)
  }
  const payload={format:'NOTA-Drive-1',notes,tags,excluded:[...excluded]};
  return {payload,next:{...local,notes:[...notes.map(n=>({...n,...extras.get(n.id)})),...retained,...samples],tags,excluded:[...excluded]},base,conflicts,uploads,downloads}
 }
 const root='https://www.googleapis.com/drive/v3/files',uploadRoot='https://www.googleapis.com/upload/drive/v3/files';
 async function find(call){
  const params=new URLSearchParams({q:"trashed = false and appProperties has { key='notaKind' and value='sync1' }",fields:'nextPageToken,files(id,version,size,ownedByMe)',spaces:'drive',pageSize:'5'});
  const {files,nextPageToken}=await call(root+'?'+params);
  const own=files.filter(f=>f.ownedByMe);
  if(own.length>1||nextPageToken)throw Error('في أكتر من ملف مزامنة على Drive. راجع ملفات NOTA-Sync قبل المحاولة تاني.');
  return own[0]
 }
 async function run(auth,api){
  const stateKey='nota.sync.1.'+auth.id;
  const call=(url,opts)=>api(url,auth.token,opts);
  const initial=JSON.stringify(db),local=JSON.parse(initial);
  let prev=null;try{prev=JSON.parse(localStorage.getItem(stateKey))}catch{}
  const file=await find(call);
  if(+file?.size>4900000)throw Error('ملف المزامنة كبير. نزّل نسخة محلية من الإعدادات.');
  const remote=file?await call(root+'/'+encodeURIComponent(file.id)+'?alt=media'):{format:'NOTA-Drive-1',notes:[],tags:[],excluded:[]};
  let result;
  try{result=await merge(local,remote,file&&prev?.file===file.id?prev.base:{})}catch{throw Error('ملف المزامنة غير صالح. ما غيّرناش بياناتك.')}
  const data=JSON.stringify(result.payload);
  if(new Blob([data]).size>4900000)throw Error('حجم الملاحظات أكبر من حد المزامنة. صدّر نسخة من الإعدادات.');
  const verify=await find(call);
  if(verify?.id!==file?.id||verify?.version!==file?.version||JSON.stringify(db)!==initial)throw Error('حصل تعديل من جهاز تاني. اضغط مزامنة مرة كمان.');
  const next=JSON.stringify(result.next);
  let id=file?.id;
  if(!file){
   const boundary='nota'+uid();
   const meta={name:'NOTA-Sync.json',mimeType:'application/json',appProperties:{notaKind:'sync1'}};
   const body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n--'+boundary+'\r\nContent-Type: application/json\r\n\r\n'+data+'\r\n--'+boundary+'--\r\n';
   id=(await call(uploadRoot+'?uploadType=multipart&fields=id',{body,type:'multipart/related; boundary='+boundary})).id
  }else if(JSON.stringify(remote)!==data){
   id=(await call(uploadRoot+'/'+encodeURIComponent(id)+'?uploadType=media&fields=id',{method:'PATCH',body:data})).id
  }
  if(!id||JSON.stringify(db)!==initial)throw Error('راجع آخر نسخة عندك وكرر المزامنة.');
  try{localStorage.setItem(key,next)}catch{throw Error('اتحدّث ملف Drive بس مفيش مساحة كفاية هنا. وفر مساحة وكرر المزامنة.')}
  for(const n of local.notes){
   const item=result.next.notes.find(x=>x.id===n.id);
   if(item&&!n.sample&&plain(n)!==plain(item))timeline.put(n,true)
  }
  db=result.next;lastRaw=next;render();
  try{localStorage.setItem(stateKey,JSON.stringify({file:id,base:result.base,at:Date.now()}))}catch{}
  return result
 }
 return {run,merge}
})();
