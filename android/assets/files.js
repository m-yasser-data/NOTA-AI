'use strict';
desk.on('files',()=>bridge.open(desk.source?'':'tools'));
desk.on('meeting',()=>{
 const {frame,close,at,button,error}=desk;
 function meeting(){
  const saveMeeting=()=>{
   const body=at('meetingText').value.trim();if(!body)return error('ضيف ملخّص الأول.');
   const tasks=[...desk.pane.querySelectorAll('[data-meeting]:checked')].map(c=>({text:c.parentElement.querySelector('input[type=text]').value.trim(),done:false,id:uid()})).filter(t=>t.text);
   const note={...fresh(),title:at('meetingName').value.trim(),body,tasks,list:!!tasks.length,art:'books',color:'mint'};
   close();if(editor.open)finish();db.notes.unshift(note);save();navigate('all');openEditor(note.id)
  };
  frame('files',`<p>اكتب محضر الاجتماع أو اختار ملف نصّي. هنستخرج بنود المتابعة على جهازك.</p>
   <label class="a-field">عنوان الملاحظة<input class="field" id="meetingName" value="ملخّص الاجتماع" maxlength="160"></label>
   <label class="a-field">ملخّص الاجتماع<textarea rows="5" dir="auto" class="field" id="meetingText" maxlength="100000"></textarea></label>
   <label class="d-file">فتح ملف نصّي أو Markdown<input type="file" id="meetingFile" accept=".md,.txt,text/plain,text/markdown"></label>
   <div id="meetingActions"></div><p class="d-muted">بيتم استخراج المهام داخل نوتة. راجع الاختيارات قبل الحفظ.</p>${button(saveMeeting,'حفظ كملاحظة','check','primary a-wide')}`,'tools','محضر اجتماع');
  const input=at('meetingText');
  input.oninput=()=>{
   const tasks=engine.extract(input.value),decisions=input.value.split('\n').filter(t=>/قررنا|قرارات|اتفقنا|decision|ميعاد|موعد|deadline/i.test(t));
   at('meetingActions').innerHTML=(decisions.length?'<h3>قرارات ومواعيد محتملة</h3>'+decisions.slice(0,6).map(t=>'<p dir="auto">'+esc(t)+'</p>').join(''):'')+(tasks.length?'<h3>مهام مقترحة</h3>'+tasks.map((t,i)=>`<div class="d-row"><input type="checkbox" aria-label="ضم المهمة ${i+1}" data-meeting checked><input class="field" type="text" aria-label="اقتراح ${i+1}" dir="auto" value="${esc(t)}"></div>`).join(''):'')
  };
  at('meetingFile').onchange=async e=>{
   const f=e.target.files[0];if(!f)return;if(f.size>100000)return error('اختار ملف أصغر من ١٠٠ كيلوبايت.');
   try{const data=await f.text();if(!input.isConnected)return;input.value=data;input.oninput()}catch{error('تعذّرت قراءة الملف. جرّب اللصق.')}
  }
 }
 meeting();
});
