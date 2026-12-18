'use strict';
const mediaDB=(method,id,data)=>new Promise((resolve,reject)=>{
 const request=indexedDB.open('NOTA-files',1);
 request.onupgradeneeded=()=>request.result.createObjectStore('files');
 request.onerror=()=>reject(request.error);
 request.onsuccess=()=>{
  const database=request.result;
  const tx=database.transaction('files',method==='get'?'readonly':'readwrite'),s=tx.objectStore('files');
  const op=method==='put'?s.put(data,id):s[method](id);
  tx.oncomplete=()=>{database.close();resolve(op.result)};
  tx.onabort=()=>{database.close();reject(tx.error)}
 }
});
function removeFiles(n){for(const f of n.files||[])mediaDB('delete',f.id).catch(()=>{})}
desk.on('media',()=>{
 const {pane,at,frame,row,tip,error,button,tile,close}=desk;
 const note=edit;
 let stream,recorder,recordTimer,stopped=false,tempUrl,controller,ocrCancel,processing=false;
 function release(){
  clearTimeout(recordTimer);if(recorder?.state==='recording')recorder.stop();
  stream?.getTracks().forEach(t=>t.stop());stream=null;
  if(tempUrl)URL.revokeObjectURL(tempUrl);tempUrl=null;
  controller?.abort();ocrCancel?.()
 }
 desk.dispose(()=>{stopped=true;release()});
 async function add(file,name){
  if(!file||processing||stopped)return;
  if(file.size>24000000||!file.size)return error('اختار ملف حجمه أقل من ٢٤ ميجابايت وفيه بيانات.');
  if(!/^(image\/(png|webp|jpeg|gif)|audio\/)/i.test(file.type))return error('اختار صورة PNG أو JPG أو WebP أو ملف صوتي.');
  const id=uid();processing=true;
  try{
   await mediaDB('put',id,file);
   if(stopped||note!==edit){await mediaDB('delete',id);return}
   if(!meaningful(note))note.title=name;
   note.files=[...(note.files||[]),{id,name}];historyStack=[];forward=[];restoreFields();commit();home()
  }catch{error('تعذّر حفظ الملف. راجع مساحة المتصفح.')}finally{processing=false}
 }
 async function record(){
  if(processing||recorder?.state==='recording')return;
  if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)return error('التسجيل غير متاح هنا. تقدر تختار تسجيل محفوظ عندك.');
  processing=true;
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:true});
   if(stopped){release();return}
   const chunks=[];recorder=new MediaRecorder(stream);
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   recorder.onstop=()=>{
    const type=recorder.mimeType||'audio/webm',f=new Blob(chunks,{type});
    clearTimeout(recordTimer);stream?.getTracks().forEach(t=>t.stop());stream=null;
    if(!stopped){home();add(f,'تسجيل '+new Date().toLocaleDateString('ar-EG')+(type.includes('mp4')?'.mp4':type.includes('ogg')?'.ogg':'.webm'))}
   };
   recorder.start(1000);recordTimer=setTimeout(()=>{if(recorder?.state==='recording')recorder.stop()},600000);
   frame('media','<div class="d-safe">'+icon('clock',false,34)+'<strong>جاري التسجيل…</strong><p>حد أقصى ١٠ دقايق. إغلاق النافذة بيلغي التسجيل.</p></div>'+button(()=>recorder.stop(),'إيقاف وحفظ','check','primary a-wide'),'')
  }catch{release();error('التسجيل ما بدأش. راجع إذن الميكروفون أو اختار ملف صوتي.')}finally{processing=false}
 }
 function home(){
  release();
  frame('media',tip('الصور والتسجيلات بتتحفظ في المتصفح ده بس. المزامنة والنسخة النصّية مش بتشملهم. نزّل الملفات المهمة قبل تغيير الجهاز.')+
   button(record,'سجّل صوت','plus','primary a-wide')+button(()=>drawPad(),'رسمة جديدة','pen','secondary a-wide')+
   '<label class="d-file">اختار صورة أو تسجيل<input type="file" id="pickMedia" accept="image/png,image/jpeg,image/webp,image/gif,audio/*"></label>'+
   (note.files||[]).map(f=>tile(()=>view(f),f.name,'عرض أو تنزيل','clip','sky')).join(''),'');
  at('pickMedia').onchange=e=>{const f=e.target.files[0];if(f)add(f,f.name)}
 }
 async function view(f){
  try{
   const file=await mediaDB('get',f.id);
   if(stopped)return;
   if(!file)return error('الملف مش موجود على الجهاز ده.');
   const photo=file.type.startsWith('image/');
   release();tempUrl=URL.createObjectURL(file);
   const remove=()=>frame('media','<p>مسح المرفق من الجهاز نهائي ومفيش تراجع.</p>'+row(button(async()=>{
    note.files=note.files.filter(x=>x.id!==f.id);historyStack=[];forward=[];commit();
    if(!failed)await mediaDB('delete',f.id).catch(()=>{});
    if(!stopped)home()
   },'حذف نهائي','','dangerButton'),button(home,'إلغاء')),'');
   frame('media','<h3 dir="auto">'+esc(f.name)+'</h3>'+(photo?'<img id="mediaPreview" alt="معاينة الصورة">':'<audio id="mediaPreview" controls></audio>')+
    row(button(()=>download(f.name,file,file.type),'تنزيل','download'),button(remove,'حذف','trash','danger'))+
    (photo?button(()=>drawPad(file),'ارسم على الصورة','pen','secondary a-wide')+tip('قراءة عربية وإنجليزية على الجهاز باستخدام Tesseract.js. هتحتاج إنترنت لتحميل المحرّك وملفات اللغات، والصور الكبيرة ممكن تاخد وقت.')+button(()=>scan(file),'تحميل المحرّك وقراءة الصورة','search','primary a-wide'):
    notaAssistant.hasGroq()?tip('تفريغ اختياري. بضغط الزر هنبعت التسجيل ده فقط إلى Groq Whisper. التكلفة والاحتفاظ حسب حسابك وسياسة المزوّد.')+button(()=>transcribe(file,f.name),'إرسال الصوت لـ Groq','spark','primary a-wide'):tip('لو عايز تفريغ صوتي اختياري، اربط Groq من مساعد NOTA. التسجيل هيفضل متاح من غير ربط.'))+
    '<div id="extraction" role="status"></div>',home);
   at('mediaPreview').src=tempUrl
  }catch{error('تعذّر فتح المرفق.')}
 }
 function showText(text){
  if(stopped||!at('extraction'))return;
  if(!text.trim())return error('ملقيناش نص واضح. جرّب ملف تاني.');
  at('extraction').innerHTML='<label class="a-field">راجع النص<textarea id="extracted" class="field" dir="auto" rows="5"></textarea></label>'+button(()=>{
   const value=at('extracted').value.trim();if(!value)return;
   snapshot();note.body=[note.body,value].filter(Boolean).join('\n\n');close();restoreFields();commit()
  },'أضف للملاحظة','plus','primary a-wide');at('extracted').value=text
 }
 async function transcribe(file,name){
  if(processing)return;processing=true;controller=new AbortController();
  at('extraction').textContent='جاري التفريغ…';
  const timer=setTimeout(()=>controller.abort(),90000);
  try{const text=await notaAssistant.transcribe(file,name,controller.signal);if(!controller.signal.aborted)showText(text)}
  catch{if(at('extraction')){at('extraction').textContent='';error('تعذّر تفريغ التسجيل. راجع حصة Groq ونوع الملف والاتصال.')}}finally{processing=false;clearTimeout(timer)}
 }
 function scan(file){
  if(processing)return;processing=true;
  const status=at('extraction');status.textContent='جاري تحميل المحرّك وتحليل الصورة…';
  const frame=document.createElement('iframe');frame.hidden=true;
  frame.setAttribute('sandbox','allow-scripts');frame.src='./ocr.html';frame.referrerPolicy='no-referrer';
  const cancel=()=>{frame.remove();window.removeEventListener('message',receive);clearTimeout(timer);processing=false;ocrCancel=null};
  const fail=()=>{cancel();status.textContent='';error('المحرّك مش متاح حاليًا. راجع الإنترنت أو جرّب صورة أصغر.')};
  const timer=setTimeout(fail,120000);
  function receive(e){
   if(e.source!==frame.contentWindow||e.origin!=='null')return;
   if(e.data==='ready')frame.contentWindow.postMessage({image:file},'*');
   else if(typeof e.data?.result==='string'){cancel();status.textContent='';showText(e.data.result)}
   else if(e.data==='error')fail()
  }
  ocrCancel=cancel;window.addEventListener('message',receive);status.append(frame)
 }
 home()
});
