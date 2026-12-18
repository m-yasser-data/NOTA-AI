'use strict';
desk.on('links',()=>{
 const {frame,close,source,tip,at,row,button,tile,error}=desk;
 const channels={telegram:'تليجرام',outlook:'تقويم Outlook'};
 function home(){
  const google=mode=>{close();notaServices.open(mode,source)};
  const apps=[
   ['stores','حسابات المتاجر','تفضيلات التسوق وفتح الحسابات',()=>desk.go('stores'),'<img src="./shop.webp" width="40" height="40" alt="">'],
   ['send','البريد ومشاركة الجهاز','راجع النص قبل إرساله لأي تطبيق',()=>shareNote(home),icon('share')],
   ['google','ربط بخدمات Google','تسجيل دخول · التقويم والنسخ الاحتياطي',()=>google('google'),$('#googleLogo').innerHTML],
   ['ms','ربط بخدمات مايكروسوفت','Outlook ونسخة لـ OneDrive',ms,'<i></i>'],
   ['telegram','ربط بتليجرام','مشاركة نص بعد مراجعته',()=>shareForm('telegram'),'<svg viewBox="0 0 24 24" height="24"><path fill="white" d="M2 11L22 3l-4 18-7-6 7-8-10 7Z"/></svg>'],
   ['files','ملفات الملاحظات','استيراد وتصدير ملفات نصية وMarkdown',()=>bridge.open(home),icon('note')],
   ['minutes','محضر اجتماع','حوّل كلام الاجتماع لقرارات ومهام في نوتة',meeting,icon('talk')]
  ];
  frame('links','<p class="d-muted">راجع اللي هيتشارك قبل ما يخرج من نوتة.</p>'+
   (!editor.open?tile(()=>google('cloud'),'مزامنة Google Drive','دمج ملاحظاتك بين أجهزتك عند الطلب','cloud','sky'):'')+
   tile('lab','خيارات المطورين','تجميع ذكي · وكيلك الشخصي · MCP · أمان المفاتيح','spark','yellow')+
   apps.map(([id,label,hint,fn,graphic])=>tile(fn,label,hint,'plug','sky','<span class="d-brand '+id+'">'+graphic+'</span>')).join('')+
   tip('Google بيدعم ربط الحساب. باقي الخدمات بتستخدم المشاركة أو الاستيراد وقت ما تحتاجهم، من غير وصول مستمر لملاحظاتك.'),'')
 }
 function shareNote(back){
  const list=source?[source]:db.notes.filter(n=>n.status==='active');
  function send(native){
   const text=at('sendBody').value.trim(),title=at('sendTitle').value.trim();
   if(!text)return error('اكتب نص الأول.');
   if(native)return navigator.share({title,text}).catch(e=>{if(e.name!=='AbortError')error('المشاركة مش متاحة هنا.')});
   const url='mailto:?subject='+encodeURIComponent(title)+'&body='+encodeURIComponent(text);
   if(url.length>6000)return error('النص طويل على رابط البريد. اختصره أو استخدم مشاركة الجهاز.');
   location.href=url
  }
  frame('links',`<select class="field" id="sendPick" aria-label="اختار ملاحظة"><option value="">رسالة جديدة</option>${list.map((n,i)=>'<option value="'+i+'">'+esc(titleOf(n).slice(0,70))+'</option>').join('')}</select>
  <label>العنوان<input class="field" id="sendTitle"></label><label>النص<textarea rows="6" id="sendBody" class="field"></textarea></label>${row(button(()=>send(false),'فتح مسودة بريد','pen','primary'),navigator.share?button(()=>send(true),'مشاركة الجهاز','share'):'')}${tip('راجع الكلام قبل المشاركة. اختار المستلم بنفسك في تطبيق البريد أو المشاركة.')}`,back,'البريد ومشاركة الجهاز');
  at('sendPick').onchange=e=>{const n=list[e.target.value];at('sendTitle').value=n?titleOf(n):'';at('sendBody').value=n?plain({...n,title:''})||titleOf(n):''};
  if(source){at('sendPick').value='0';at('sendPick').dispatchEvent(new Event('change'))}
 }
 function ms(){
  frame('links',tile(()=>shareForm('outlook'),'موعد في Outlook','افتح الموعد وراجعه، أو نزّل ملف تقويم','calendar','sky')+
   tile(oneDrive,'نسخة لـ OneDrive','صدّر الملف وارفعه بنفسك من جهازك','cloud','lilac')+tip('استخدم حساب مايكروسوفت المفتوح عندك. نوتة مش بتقرأ بيانات حسابك.'),home,'خدمات مايكروسوفت')
 }
 function oneDrive(){
  frame('links',tip('نسخة JSON غير مشفّرة، تشمل الملاحظات العادية والأرشيف والسلة، من غير الخزنة أو المرفقات. نزّلها على جهازك وارفع الملف في OneDrive. استرجعها من إعدادات نوتة.')+
   row(button(exportBackup,'تصدير النسخة','download','primary'),button(()=>window.open('https://onedrive.live.com/','_blank','noopener,noreferrer'),'فتح OneDrive')),ms,'نسخة لـ OneDrive')
 }
 function shareForm(a){
  const pool=db.notes.filter(n=>n.status==='active'),date=new Date(Date.now()+3600000);
  const local=new Date(+date-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
  const limit=a==='telegram'?3500:180;
  const titles={telegram:'نص الرسالة',outlook:'عنوان الموعد'};
  const msg={telegram:'اختار تليجرام من قائمة المشاركة على جهازك، وبعدها اختار المحادثة. لو هتفتح رابط تليجرام مباشرة، النص ورابط نوتة هيظهروا في عنوان الصفحة وسجل المتصفّح. ما تحطّش بيانات خاصة.',outlook:'الموعد مدته ٣٠ دقيقة. راجعه واحفظه في Outlook. لو الرابط ما فتحش، استورد ملف التقويم.'};
  const share=async action=>{
   const text=at('shareText').value.trim();
   if(!text)return error('اكتب نص أو اختار ملاحظة الأول.');
   try{
    if(action==='native')return await navigator.share({text});
    if(action==='copy'){
     const value=text;
     if(!value.trim())return error('اكتب نص للنسخ.');
     await navigator.clipboard.writeText(value);if(at('shareHint'))at('shareHint').textContent='اتنسخ النص. الصقه في '+channels[a]+'.';return
    }
    let url;
    if(a==='outlook'){
     const start=new Date(at('msDate').value);
     if(!Number.isFinite(+start))return error('اختار تاريخ ووقت.');
     const end=new Date(+start+1800000);
     if(action==='file')return notaServices.outlookFile({label:text,start,end,minutes:10});
     url='https://outlook.live.com/calendar/0/deeplink/compose?'+new URLSearchParams({path:'/calendar/action/compose',rru:'addevent',subject:text,startdt:start.toISOString(),enddt:end.toISOString()})
    }else{
     url='https://t.me/share/url?'+new URLSearchParams({url:location.origin+'/',text});
     if(a==='telegram'&&url.length>2000)return error('الرسالة طويلة على الرابط. استخدم المشاركة أو النسخ.')
    }
    window.open(url,'_blank','noopener,noreferrer')
   }catch(e){if(e.name!=='AbortError')error('حدّد النص وانسخه يدويًا.')}
  };
  frame('links',`<p>${msg[a]}</p><label class="a-field">من ملاحظة<select id="sharePick" class="field"><option value="">اكتب بنفسك</option>${pool.map(n=>`<option value="${esc(n.id)}" ${n.id===source?.id?'selected':''}>${esc(titleOf(n).slice(0,60))}</option>`).join('')}</select></label>
  <label class="a-field">${titles[a]}<textarea class="field" id="shareText" dir="auto" rows="${a==='telegram'?5:2}" maxlength="${limit}"></textarea></label>
  ${a==='outlook'?`<label class="a-field">ميعاد البداية<input type="datetime-local" class="field" id="msDate" value="${local}"></label>`:''}
  ${tip(a==='outlook'?'العنوان هيتضاف لرابط الخدمة. استخدم عنوان عام لو المحتوى خاص.':'مش هنبعت حاجة تلقائيًا.')}
  ${row(a==='outlook'?button(()=>share('file'),'تنزيل ‎.ics','download'):button(()=>share('copy'),'نسخ','copy'),a==='telegram'&&navigator.share?button(()=>share('native'),'مشاركة','share','primary'):'',button(()=>share('external'),'فتح '+channels[a],'',a==='telegram'&&navigator.share?'secondary':'primary'))}<p id="shareHint" class="d-muted" role="status"></p>`,a==='outlook'?ms:home,channels[a]);
  at('sharePick').onchange=()=>{
   const n=get(at('sharePick').value);
   const text=n?(a==='telegram'?plain(n):titleOf(n)):'';
   at('shareText').value=text.slice(0,limit);
   at('shareHint').textContent=text.length>limit?'المعروض جزء من النص. راجعه قبل المشاركة.':''
  };at('sharePick').onchange()
 }
 function meeting(){
  const saveMeeting=()=>{
   const body=at('meetingText').value.trim();if(!body)return error('ضيف ملخّص الأول.');
   const tasks=[...desk.pane.querySelectorAll('[data-meeting]:checked')].map(c=>({text:c.parentElement.querySelector('input[type=text]').value.trim(),done:false,id:uid()})).filter(t=>t.text);
   const note={...fresh(),title:at('meetingName').value.trim(),body,tasks,list:!!tasks.length,art:'books',color:'mint'};
   close();if(editor.open)finish();db.notes.unshift(note);save();navigate('all');openEditor(note.id)
  };
  frame('links',`<p>اكتب محضر الاجتماع أو اختار ملف نصّي. هنستخرج بنود المتابعة على جهازك.</p>
   <label class="a-field">عنوان الملاحظة<input class="field" id="meetingName" value="ملخّص الاجتماع" maxlength="160"></label>
   <label class="a-field">ملخّص الاجتماع<textarea rows="5" dir="auto" class="field" id="meetingText" maxlength="100000"></textarea></label>
   <label class="d-file">فتح ملف نصّي أو Markdown<input type="file" id="meetingFile" accept=".md,.txt,text/plain,text/markdown"></label>
   <div id="meetingActions"></div><p class="d-muted">بيتم استخراج المهام داخل نوتة. راجع الاختيارات قبل الحفظ.</p>${button(saveMeeting,'حفظ كملاحظة','check','primary a-wide')}`,home,'محضر اجتماع');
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
 home()
});
