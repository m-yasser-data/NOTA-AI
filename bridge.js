'use strict';
const bridge=(()=>{
 const fileName=s=>s.replace(/[\x00-\x1f\\/:*?"<>|#^[\]]/g,' ').replace(/\.\.+/g,' ').trim().slice(0,90)||'NOTA';
 function markdown(n){
  return [n.title?'# '+n.title.replace(/\n/g,' '):'',n.body,n.tasks.filter(t=>t.text.trim()).map(t=>'- ['+(t.done?'x':' ')+'] '+t.text.replace(/\n/g,' ')).join('\n')].filter(Boolean).join('\n\n')
 }
 function parse(text,fallback){
  const lines=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split('\n'),tasks=[];
  const title=/^#\s+/.test(lines[0])?lines.shift().slice(2).trim():fallback;
  let code=false;
  const body=lines.filter(line=>{
   if(/^\s*(?:```|~~~)/.test(line))code=!code;
   const match=!code&&line.match(/^[-*+] \[([ xX])\]\s+(.+)/);
   if(!match)return true;
   tasks.push({text:match[2],done:match[1]!==' ',id:uid()});return false
  }).join('\n').trim();
  return {title,body,tasks,list:!!tasks.length}
 }
 function open(back){
  const {at,source,frame,button,error,tip}=desk;
  const notes=source?[source]:db.notes.filter(n=>n.status==='active').sort((a,b)=>b.updated-a.updated);
  const items=notes.map(n=>({name:titleOf(n),text:markdown(n)}));
  const copy=async()=>{
   const input=at('bText');
   if(!input.value.trim())return error('اكتب نص الأول.');
   try{await navigator.clipboard.writeText(input.value);if(at('bCopy'))at('bCopy').textContent='تم النسخ'}catch{input.select();error('انسخ النص المحدد يدويًا.')}
  };
  function importNote(){
   const text=at('bText').value.trim();
   if(!text)return error('اختار ملف أو الصق النص الأول.');
   const data=parse(text,at('bFile').files?.[0]?.name.replace(/\.[^.]+$/,'')||'ملاحظة مستوردة');
   desk.close();if(editor.open)finish();navigate('all');openEditor();Object.assign(edit,data);restoreFields();commit()
  }
  frame('links',`<label>اختار ملاحظة
   <select class="field" id="bItem"><option value="">الصق نص أو افتح ملف</option>
   ${items.map((x,i)=>`<option value="${i}">${esc(x.name.slice(0,85))}</option>`).join('')}</select></label>
   <label>نص Markdown<textarea class="field" id="bText" aria-label="نص Markdown" dir="auto" rows="6" maxlength="150000"></textarea></label>
   ${tip('الملف النصي بيشمل العنوان والنص وقائمة المهام. استخدم النسخة الاحتياطية لحفظ المواعيد والخطوات والأولويات.','note')}
   <div class="vActions">${button(copy,'نسخ','copy','secondary','id="bCopy"')}
    ${button(()=>{const text=at('bText').value;if(!text.trim())return error('اختار ملاحظة الأول.');download(fileName(text.split('\n')[0])+'.md',text,'text/markdown;charset=utf-8')},'تنزيل ‎.md','download')}</div>
   <hr><label class="d-file">اختار ملف Markdown<input type="file" id="bFile" accept=".md,.txt,text/markdown,text/plain"></label>
   <p class="d-muted">راجع الملف فوق. أول عنوان رئيسي هيبقى اسم الملاحظة ومربعات الاختيار هتبقى مهام.</p>${button(importNote,'استيراد كملاحظة جديدة','plus','secondary a-wide')}`,back,'ملفات الملاحظات');
  const input=at('bText'),select=at('bItem');
  input.oninput=()=>{at('bCopy').textContent='نسخ';at('dErr').hidden=true};
  select.onchange=()=>{
   const it=items[select.value];
   input.value=it?.text||'';input.oninput();
   at('bFile').value=''
  };
  if(source&&items.length){select.value='0';select.onchange()}
  at('bFile').onchange=async e=>{
   const file=e.target.files[0];if(!file)return;
   if(file.size>150000)return error('اختار ملف أصغر من ١٥٠ كيلوبايت.');
   try{const text=await file.text();if(input.isConnected){select.value='';input.value=text;input.oninput()}}catch{if(input.isConnected)error('تعذّر فتح الملف.')}
  }
 }
 return {open,parse,markdown}
})();

