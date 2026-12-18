'use strict';
const sealedNotes=(()=>{
 const random=n=>crypto.getRandomValues(new Uint8Array(n)),encode=new TextEncoder();
 const pack=bytes=>{let s='';for(let i=0;i<bytes.length;i+=8000)s+=String.fromCharCode(...bytes.subarray(i,i+8000));return btoa(s)};
 const unpack=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
 async function derive(password,salt){
  const pass=await crypto.subtle.importKey('raw',encode.encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt},pass,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])
 }
 async function seal(key,salt,rows){
  const iv=random(12);
  const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encode.encode(JSON.stringify(rows)));
  return JSON.stringify({kind:'NOTA-safe-v1',salt:pack(salt),iv:pack(iv),cipher:pack(new Uint8Array(data))})
 }
 async function unlock(password,raw){
  const doc=raw?JSON.parse(raw):null;
  if(raw&&doc?.kind!=='NOTA-safe-v1')throw Error();
  const salt=doc?unpack(doc.salt):random(16);if(salt.length!==16)throw Error();
  const key=await derive(password,salt);
  const rows=doc?JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:unpack(doc.iv)},key,unpack(doc.cipher)))):[];
  if(!Array.isArray(rows)||rows.some(n=>typeof n.title!=='string'||typeof n.body!=='string'||typeof n.id!=='string'||!Number.isFinite(n.updated)))throw Error();
  return {salt,key,rows}
 }
 return {unlock,seal}
})();
desk.on('vault',()=>{
 const {frame,close,tip,at,error,button,tile,row,fmt}=desk,name='nota.lockbox.1';
 let raw=null,box=null,closed=false,timer=0,busy=false,backup=null,draft=null,seq=0;
 const incoming=desk.source;
 let minutes=3;try{const value=Number(localStorage.getItem('nota.safe.timeout'));if([1,3,5,10].includes(value))minutes=value}catch{}
 const page=(html,label)=>{seq++;draft=null;frame('vault',html,'',label)};
 const stop=()=>{if(!closed)close()};
 const touch=()=>{clearTimeout(timer);timer=setTimeout(stop,minutes*60000)};
 const hideSafe=()=>{if(document.hidden&&box)stop()};
 const change=e=>{if(e.key===name||e.key===null){draft=null;stop()}};
 function lock(){
  if(!busy&&draft&&box){
   const update=draft();
   if(update){
    const base=raw;
    sealedNotes.seal(box.key,box.salt,update).then(value=>{if(localStorage.getItem(name)===base)localStorage.setItem(name,value)}).catch(()=>toast('تعذّر حفظ مسوّدة الخزنة.'))
   }
  }
  closed=true;box=null;backup=null;draft=null;raw=null;clearTimeout(timer);
  for(const type of ['click','input','keydown'])desk.pane.removeEventListener(type,touch);
  document.removeEventListener('visibilitychange',hideSafe);window.removeEventListener('storage',change)
 }
 desk.dispose(lock);
 if(!crypto.subtle)return page('<p>التشفير محتاج متصفح حديث على HTTPS.</p>');
 try{raw=localStorage.getItem(name)}catch{return page('<p>تخزين المتصفح مقفول. افتحه عشان تقدر تستخدم الخزنة.</p>')}
 for(const type of ['click','input','keydown'])desk.pane.addEventListener(type,touch);
 document.addEventListener('visibilitychange',hideSafe);window.addEventListener('storage',change);
 async function persist(rows){
  try{
   const data=await sealedNotes.seal(box.key,box.salt,rows);
   if(closed)return false;
   if(localStorage.getItem(name)!==raw){draft=null;stop();return false}
   localStorage.setItem(name,data);raw=data;box.rows=rows;return true
  }catch{if(!closed)error('تعذّر الحفظ. راجع مساحة الجهاز وإعدادات المتصفح.');return false}
 }
 function gate(){
  const create=!raw&&!backup;
  page(`<div class="d-safe">${icon('lock',false,32)}<strong>${backup?'استرجاع نسخة مشفّرة':create?'أنشئ خزنتك':'افتح خزنتك'}</strong><p>المحتوى على الجهاز ده بس. مفيش بحث عام أو مزامنة أو ذكاء اصطناعي جوّه الخزنة.</p></div>
   <form id="safeGate"><label class="a-field">كلمة سر الخزنة<input class="field" id="safePass" type="password" autocomplete="${create?'new-password':'current-password'}" minlength="10" maxlength="256" required></label>
   ${create?`<label class="a-field">تأكيد كلمة السر<input class="field" id="safeAgain" type="password" autocomplete="new-password" minlength="10" maxlength="256" required></label>
   <p class="d-muted">اختار ١٠ حروف على الأقل. لو نسيت كلمة السر مش هتقدر تسترجع الخزنة. نزّل نسخة مشفّرة قبل مسح المتصفح.</p>`:''}
   <button class="primary a-wide">${backup?'فتح واسترجاع':create?'إنشاء الخزنة':'فتح الخزنة'}</button></form>
   ${!raw?`<label class="d-file">استرجاع من ملف خزنة مشفّر<input id="safeFile" type="file" accept=".json,application/json"></label>`:''}`);
  if(at('safeFile'))at('safeFile').onchange=async e=>{
   const f=e.target.files[0];if(!f||busy)return;
   try{if(f.size>6500000)throw Error();const text=await f.text();if(closed)return;if(JSON.parse(text).kind!=='NOTA-safe-v1')throw Error();backup=text;gate()}
   catch{error('اختار ملف خزنة نوتة مشفّر.')}
  };
  const form=at('safeGate');
  form.onsubmit=async e=>{
   e.preventDefault();if(busy)return;
   const pass=at('safePass').value;
   if(create&&(pass.trim().length<10||pass!==at('safeAgain').value))return error('راجع طول كلمة السر وتطابقها.');
   busy=true;form.querySelector('button').disabled=true;const i=seq;
   try{
    const opened=await sealedNotes.unlock(pass,backup||raw);
    if(closed||seq!==i||document.hidden)return;
    box=opened;if(!raw&&!await persist(box.rows)){box=null;return}
    if(closed)return;
    backup=null;touch();incoming?confirmMove():list()
   }catch{if(!closed)error('راجع كلمة السر وسلامة الملف.')}
   finally{busy=false;form.querySelector('button').disabled=false;form.reset()}
  }
 }
 function list(){
  page(row(button(()=>write(),'ملاحظة خاصة جديدة','plus','primary'),button(stop,'اقفل الخزنة','lock'))+
   (box.rows.map(n=>tile(()=>write(n),n.title||n.body.slice(0,52),fmt(n.updated),'lock','sky')).join('')||'<p class="d-muted">الخزنة فاضية. اكتب هنا أو انقل ملاحظة من قائمة خياراتها.</p>')+
   tip('تشفير AES-GCM على جهازك. الخزنة بتتقفل لما تسيب الصفحة. النسخة العادية مش بتشملها.')+
   '<label class="a-field">القفل بعد عدم الاستخدام<select id="lockAfter" class="field">'+[1,3,5,10].map(m=>'<option value="'+m+'" '+(minutes===m?'selected':'')+'>'+arNum(m)+' د</option>').join('')+'</select></label>'+
   button(()=>download('NOTA-safe.json',raw,'application/json'),'تنزيل نسخة خزنة مشفّرة','download','secondary a-wide'))
  at('lockAfter').onchange=e=>{minutes=Number(e.target.value);touch();try{localStorage.setItem('nota.safe.timeout',String(minutes))}catch{}}
 }
 function write(n){
  const id=n?.id||uid();
  const remove=()=>page('<p>الحذف من الخزنة نهائي ومفيش تراجع.</p>'+row(button(async()=>{
   if(busy)return;busy=true;if(await persist(box.rows.filter(x=>x.id!==id))&&!closed)list();busy=false
  },'حذف نهائي','','dangerButton'),button(()=>write(n),'إلغاء')));
  page(`<form id="safeEdit" autocomplete="off"><input class="field" aria-label="عنوان خاص" id="safeName" maxlength="250" dir="auto" spellcheck="false" placeholder="عنوان خاص">
   <textarea class="field" rows="8" id="safeBody" aria-label="نص خاص" dir="auto" spellcheck="false" placeholder="اكتب هنا…"></textarea>
   <p class="d-muted">اضغط حفظ قبل ما تسيب الصفحة. عند القفل التلقائي هنحاول نحفظ مسودتك مشفّرة.</p>
   ${row('<button class="primary">حفظ مشفّر</button>',button(list,'إلغاء'),n?button(remove,'حذف','','danger'):'')}</form>`,'ملاحظة خاصة');
  at('safeName').value=n?.title||'';at('safeBody').value=n?.body||'';
  draft=()=>{
   const title=at('safeName').value,body=at('safeBody').value;
   if(!title.trim()&&!body.trim())return null;
   return [{title,body,id,updated:Date.now()},...box.rows.filter(x=>x.id!==id)]
  };
  at('safeEdit').onsubmit=async e=>{
   e.preventDefault();if(busy)return;const next=draft();
   if(!next)return error('اكتب حاجة الأول.');
   busy=true;if(await persist(next)&&!closed)list();busy=false
  }
 }
 function confirmMove(){
  page('<h3>نقل «'+esc(titleOf(incoming).slice(0,70))+'» للخزنة؟</h3><p>هنحفظ العنوان والنص والمهام كنص مشفّر. هنشيل الأصل وإصداراته من الجهاز ده، والتصنيف ومرحلة الهدف مش هيتنقلوا.</p>'+
   tip('النسخ المصدّرة والمشاركات القديمة والأجهزة التانية مستقلة. في المزامنة الجاية هتتشال الملاحظة من ملف المزامنة. راجع أي ملفات وصور سبق حفظها.')+
   row(button(move,'نقل وتشفير','lock','primary'),button(stop,'إلغاء')))
 }
 async function move(){
  if(busy)return;const n=incoming;
  if(!n||!get(n.id)||failed||!meaningful(n)||get(n.id).updated!==n.updated)return error('احفظ الملاحظة وافتحها تاني.');
  if(n.files?.length)return error('انقل أو احذف المرفقات الأول. الخزنة بتحفظ النصوص فقط.');
  busy=true;
  const next={title:n.title,body:plain({...n,title:''}),id:uid(),updated:Date.now()};
  if(await persist([next,...box.rows])&&!closed){
   try{
    if(!get(n.id)||get(n.id).updated!==n.updated)throw Error();
    dropNotes([n]);
    if(editor.open){editor.close();edit=null}editor.replaceChildren();historyStack=[];forward=[];
    db.notes=db.notes.filter(x=>x.id!==n.id);save();query.value='';render();hide(snack);undoToast=null;popup.replaceChildren();
    close();toast(failed?'اتشفّرت نسخة. حذف الأصل ما اتحفظش.':'اتنقلت للخزنة واتقفلت')
   }catch{error('في نسخة مشفّرة، لكن الملاحظة الأصلية أو إصداراتها لسه موجودة.')}
  }
  busy=false
 }
 gate()
});
