'use strict';
const voiceKit=(()=>{
 function brief(text){
  const parts=text.split(/[\n؛،!?؟;]+|[.]\s+|\s+(?=و?(?:اتفقنا|قررنا|لازم|هراجع|هجهز|هكلم|مطلوب|هنبعت|هنعمل|هتابع)\s)/u)
    .map(s=>s.trim().replace(/^و(?=اتفقنا|قررنا|لازم|هراجع|هجهز|هكلم|مطلوب|هنبعت|هنعمل|هتابع)/,'')).filter(Boolean);
  const a=engine.analyze(parts.join('\n'));
  const actions=[...new Set([...a.tasks,...parts.filter(s=>/^(هكلم|هنبعت|هتابع|هاتصل|هبعت|هشوف|هنراجع|هسلم)\s/.test(s))])].slice(0,20);
  const decisions=parts.filter(s=>/اتفقنا|قررنا|معاد|ميعاد|موعد|اعتمدنا|وافقنا|قرار|decision|agreed/i.test(s)).slice(0,10);
  return {body:'# ملخّص\n'+(a.abstract||text)+(decisions.length?'\n\n## قرارات ومواعيد محتملة\n'+decisions.join('\n'):''),actions}
 }
 function answer(text,notes,source,today){
  const q=normalized(text).trim().replace(/[؟?!،.]+$/,'');
  if(/^(سلام|اهلا|هاي|ازيك|صباح الخير|مساء الخير|مرحبا|السلام عليكم)( يا نوته)?$/.test(q))return {text:'أهلاً بيك! تحب أقرأ لك مهامك، ولا نسجل فكرة جديدة؟'};
  const find=q.match(/^(?:ابحث|دور|فتش|هات ملاحظات|فين ملاحظات|search)\s+(?:(?:لي|عن|علي|في|ملاحظاتي|بخصوص)\s+)*(.+)/);
  if(find){
   const results=notes.map(n=>[n,engine.score(n,find[1])]).filter(r=>r[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,5).map(r=>r[0]);
   return {text:results.length?'لقيت الملاحظات دي\n'+results.map(n=>titleOf(n)).join('\n'):'ملقتش ملاحظة مناسبة. جرّب كلمة تانية.',results}
  }
  if(/^(?:لخص|اختصر|اقرا|اسمعني|summarize|read)(?: |$)/.test(q)){
   const inline=text.replace(/^\S+\s*/,'').trim(),current=source&&(!inline||/^(الملاحظه|النص|الصفحه|ملاحظتي|ده|دي)/.test(normalized(inline)));
   const content=current?plain(source):inline;
   if(!content)return {text:'افتح الملاحظة واضغط «كلّم نوتة»، أو قول لخّص وبعدها الكلام.'};
   return {text:/^(اقرا|اسمعني|read)/.test(q)?content:engine.analyze(content).abstract||content}
  }
  if(/^(?:سجل|اكتب|احفظ|ضيف|فكرني|مهمه|اعمل مهمه|add task)(?: |$)/.test(q)){
   const task=/^(?:(?:سجل|اكتب|ضيف|اعمل) )?(مهمه|فكرني|add task)/.test(q);
   const line=text.replace(/^(?:(?:سجّل|سجل|اكتب|احفظ|ضيف|فكرني|اعمل|add)\s+)?(?:(?:مهم[ةه]|ملاحظ[ةه]|task)\s*[:：]?\s+)?/i,'').trim();
   if(line)return {text:'جهّزت لك '+(task?'مهمة':'ملاحظة')+' للمراجعة. اضغط حفظ لو مناسبة.',draft:line,actions:task?[line]:[]}
  }
  if(/اجتماع|محضر|اتفقنا|قررنا|حول.+مهام|meeting/.test(q)&&q.split(/\s+/).length>3){
   const b=brief(text);
   return {draft:b.body,text:b.body+(b.actions.length?'\n\n## متابعة\n'+b.actions.join('\n'):''),actions:b.actions,meeting:true}
  }
  const tasks=notes.flatMap(n=>n.tasks.filter(t=>!t.done&&t.text.trim()).map(t=>({n,line:t.text,priority:t.priority,due:t.due})));
  if(/مواعيد|يومي|النهارده|اليوم|today|اجندتي|النهاردا/.test(q)){
   const events=notes.filter(n=>((n.due===today||n.planDay===today)&&n.phase!=='done')||n.tasks.some(t=>t.due===today&&!t.done));
   const lines=events.slice(0,6).map(n=>[titleOf(n),...n.tasks.filter(t=>!t.done&&t.text.trim()&&(t.due||n.planDay||n.due)===today).slice(0,3).map(t=>[t.at,t.text].filter(Boolean).join(' '))].join('، '));
   return {text:lines.length?'عندك النهارده في نوتة\n'+lines.join('\n'):'مفيش مواعيد مسجّلة لليوم في نوتة. اسألني عن مهامي عشان تشوف الباقي.',results:events.slice(0,6)}
  }
  if(/مهام|المطلوب|ورايا|محتاج اعمل|tasks|ابد[اأ]/.test(q)){
   const top=tasks.sort((a,b)=>taskKit.rank({text:b.line,priority:b.priority,due:b.due},b.n)-taskKit.rank({text:a.line,priority:a.priority,due:a.due},a.n)).slice(0,5);
   return {text:top.length?'من مهامك المفتوحة\n'+top.map(x=>x.line).join('\n'):'مفيش مهام مفتوحة في قوائمك. قول «ضيف مهمة» وبعدها المطلوب.',results:[...new Set(top.map(x=>x.n))]}
  }
  return {text:'أقدر أدوّر في ملاحظاتك، أقرأ مهامك أو ألخّص كلامك. جرّب «دور على السفر» أو «لخّص» وبعدها فكرتك. تقدر كمان تحفظ كلامك من الزر تحت.'}
 }
 const chunks=text=>(text.replace(/https?:\/\/\S+/g,' رابط ').replace(/[#*_\x60~•]/g,' ').replace(/\n/g,'، ').trim().match(/[\s\S]{1,155}(?:\s|$)|[\s\S]{1,155}/g)||[]).filter(x=>x.trim());
 function player(status){
  const synth=window.speechSynthesis;
  let run=0,reading=false;
  function stop(){
   run++;if(reading){reading=false;synth?.cancel();status('تم إيقاف القراءة.')}
  }
  function play(text,lang,rate,allowCloud=false){
   stop();
   if(!synth||!window.SpeechSynthesisUtterance)return status('القراءة الصوتية مش مدعومة في المتصفح ده. الرد موجود قدامك.');
   const languages=synth.getVoices(),matching=languages.filter(v=>v.lang.toLowerCase().startsWith(lang.slice(0,2)));
   const voice=matching.find(v=>v.localService&&v.lang===lang)||matching.find(v=>v.localService)||(allowCloud?matching[0]:null);
   if(!voice&&!allowCloud)return status('مفيش صوت محلي مناسب جاهز. ثبّت صوت للغة المطلوبة أو افتح «كلّم نوتة» واسمح بصوت الإنترنت من إعدادات الصوت.');
   if(!voice&&languages.length)return status('مفيش صوت مناسب. راجع إعدادات تحويل النص لكلام على جهازك.');
   const lines=chunks(text),id=run;let index=0;
   const next=()=>{
    if(id!==run)return;
    if(index>=lines.length){reading=false;status('انتهت القراءة.');return}
    const u=new window.SpeechSynthesisUtterance(lines[index++]);u.lang=lang;u.rate=rate;
    if(voice)u.voice=voice;
    u.onend=next;
    u.onerror=()=>{if(id===run){reading=false;status('تعذّر تشغيل الصوت. راجع لغة الجهاز واضغط «اسمع الرد» للمحاولة.')}};
    reading=true;status('نوتة بتقرأ…');try{synth.speak(u)}catch{u.onerror()}
   };
   next()
  }
  synth?.getVoices();
  return {play,stop}
 }
 return {brief,answer,player,chunks}
})();


desk.on('voice',()=>{
 const {at,frame,close,source}=desk;
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 const privateInput=Recognition&&'processLocally' in Recognition.prototype;
 const provider=notaAssistant.voiceProvider(),groq=notaAssistant.hasGroq();
 const note=source?.status==='active'?source:null,hasNote=note&&meaningful(note);
 let live=true,recognizer=null,stream=null,recorder=null,blob=null,url='',timer=0,request=null;
 const turns=[];
 let latest=null;
 frame('voice',`<div class="vTop"><span class="vBadge">${icon('spark',false,16)} <span id="vMode">أوامر محلية</span></span>
  <label class="vCheck"><input id="vAuto" type="checkbox" checked>رد بصوت</label></div>
  <div id="vLog" aria-live="polite"></div>
  <div id="vStart"><div class="vSuggestions">${(hasNote?['لخّص الملاحظة','اقرأ الملاحظة','مهامي']:['مواعيدي النهارده','مهامي','دور على السفر']).map(q=>`<button>${q}</button>`).join('')}</div></div>
  <div class="vConsole">
   <button id="vListen" class="primary">${icon('mic')}اتكلّم</button>
   <button id="vFinish" class="secondary" hidden>${icon('stop')}إنهاء الكلام</button>
   <div class="vWave" hidden>${'<i></i>'.repeat(9)}</div>
   <button id="vStop" class="a-link" hidden>إيقاف الصوت</button>
  </div>
  <p class="d-muted" id="vState" role="status"></p>
  <details id="vFix"><summary>الميكروفون مش شغّال؟</summary><p id="micInfo" role="status"></p>
  <ol><li>لو فاتح المعاينة جوّه تطبيق، افتح نوتة في Chrome.</li><li>من معلومات الموقع جنب العنوان اختار الأذونات واسمح بالميكروفون. راجع كمان إعدادات أندرويد ← التطبيقات ← Chrome ← الأذونات.</li><li>ارجع هنا واضغط اختبار. لو الإملاء مش مدعوم، استخدم ميكروفون الكيبورد.</li></ol>
  <div class="vActions"><button id="vProbe" class="secondary">اختبار الميكروفون</button><button class="a-link" id="vKeys">إملاء بالكيبورد</button><a target="_blank" rel="noopener noreferrer" href="./">فتح نوتة منفصلة</a><button type="button" id="vCopy" class="a-link">نسخ الرابط لفتحه في Chrome</button></div></details>
  <div id="vClip" hidden><audio controls></audio><div class="d-row"><button id="vTranscribe" class="primary">تفريغ عبر Groq</button><button class="a-link" id="vForget">مسح التسجيل</button></div><small>التفريغ بيرسل الصوت لـ Groq فقط. راجع النص قبل إرساله للنموذج.</small></div>
  <textarea id="vDraft" dir="auto" class="field" aria-label="رسالتك" rows="3" maxlength="16000" placeholder="اتكلّم وراجع كلامك هنا أو اكتب رسالتك…"></textarea>
  <div id="vCloud">${provider?`<label class="vCheck"><input type="checkbox" id="vOnline">اسأل النموذج · <bdi>${esc(provider)}</bdi></label>
  ${hasNote?'<label class="vCheck" hidden id="vAttachLabel"><input type="checkbox" id="vAttach">ضم نص الملاحظة الحالية ومهامها</label><pre id="vAttached" class="vBubble" hidden></pre>':''}
  <p id="vExplain" class="d-muted" hidden>الإرسال هيشارك الرسالة وآخر ٣ تبادلات مع النموذج في الجلسة دي. حسب حدود حسابك وتكلفته.</p>`:''}</div>
  <div class="vActions"><button id="vSend" class="primary">إرسال</button><button id="vBrief" class="secondary">ملخّص ومهام</button><button id="vKeep" class="a-link">حفظ كلامي</button></div>
  <button hidden id="vCancel" class="a-link a-wide">إلغاء الطلب</button>
  <details class="vOptions" ${!Recognition||groq?'open':''}><summary>إعدادات الصوت${groq?' وتسجيل رسالة':''}</summary>
    ${privateInput?'<label class="vCheck"><input type="checkbox" id="vPrivate">إملاء على الجهاز فقط للجلسة دي</label><small>محتاج حزمة اللغة على الجهاز. لو مش متاحة هنوقف الإملاء. الاختيار ده خاص بزر «اتكلّم» بس.</small>':''}
    <label class="vCheck"><input type="checkbox" id="vHands">نفّذ الأمر المحلي بمجرد ما أخلص كلامي</label><div class="d-pair"><label>لغة الصوت<select class="field" id="vLang"><option value="ar-EG">عربي مصري</option><option value="ar-SA">عربي</option><option value="en-US">English</option></select></label>
    <label>سرعة الرد<select class="field" id="vRate"><option value=".8">بطيء</option><option value="1" selected>عادي</option><option value="1.25">سريع</option></select></label></div>
    <label class="vCheck"><input type="checkbox" id="vRemote">السماح بصوت عبر الإنترنت لو مفيش صوت محلي</label>
    <small>ده ممكن يشارك نص الرد مع خدمة القراءة في الجهاز.</small>
    ${groq?`<div class="d-row"><button id="vRecord" class="secondary">${icon('mic')}تسجيل رسالة</button><label class="d-file">اختيار صوت<input id="vFile" type="file" accept=".webm,.mp3,.m4a,.mp4,.wav,.ogg,.flac"></label></div><small>سجّل لحد ٣ دقايق أو اختار ملف لحد ٢٠ ميجابايت.</small>`:'<button id="vConnect" class="a-link a-wide">ربط أو فتح المساعد وإعدادات API</button><small>ربط Groq اختياري لتفريغ تسجيل محفوظ أو رسالة صوتية. الخروج بيمسح المحادثة المؤقتة.</small>'}
  </details>
  <p class="d-muted">زر «اتكلّم» بيستخدم إملاء المتصفح، وممكن يبعت الصوت لخدمة التعرف على الكلام حتى مع الأوامر المحلية. استأذن المشاركين قبل تسجيلهم. الجلسة مؤقتة.</p>`,'');
 const draft=at('vDraft'),log=at('vLog'),mic=at('vListen'),finishBtn=at('vFinish'),audio=at('vClip').querySelector('audio');
 const initial=Recognition?'اضغط «اتكلّم» وقول طلبك. الإملاء ممكن يستخدم الإنترنت.':'الإملاء مش متاح هنا. استخدم ميكروفون لوحة المفاتيح أو اكتب رسالتك.';
 const say=s=>{if(live)at('vState').textContent=s};
 const speaker=voiceKit.player(s=>{if(live){say(s);at('vStop').hidden=!s.includes('بتقرأ')}});
 const play=text=>{audio.pause();speaker.play(text,at('vLang').value,+at('vRate').value,at('vRemote').checked)};
 say(initial);mic.hidden=!Recognition;
 function mode(state=''){
  if(!live)return;
  const recording=state==='dictate'||state==='record';
  for(const b of desk.pane.querySelectorAll('button,input,textarea,select')){
   if(!b.matches('[data-d=close],#vFinish,#vCancel,#vStop'))b.disabled=!!state
  }
  finishBtn.hidden=!recording;mic.hidden=recording||!Recognition;
  desk.pane.querySelector('.vWave').hidden=!recording;
  at('vCancel').hidden=state!=='pending';draft.readOnly=!!state;
  if(recording)finishBtn.scrollIntoView({block:'nearest'})
 }
 function clearClip(){
  audio.pause();audio.removeAttribute('src');if(url)URL.revokeObjectURL(url);url='';blob=null;
  if(live)at('vClip').hidden=true
 }
 function release(){
  clearTimeout(timer);
  const r=recognizer;recognizer=null;try{r?.abort()}catch{}
  const m=recorder;recorder=null;try{if(m?.state==='recording')m.stop()}catch{}
  stream?.getTracks().forEach(t=>t.stop());stream=null
 }
 function suspend(){
  if(document.hidden&&live){speaker.stop();audio.pause();if(recognizer||recorder){release();mode();say('تم إيقاف الميكروفون عشان خرجت من الصفحة.')}}
 }
 document.addEventListener('visibilitychange',suspend);
 desk.dispose(()=>{live=false;document.removeEventListener('visibilitychange',suspend);request?.abort();release();clearClip();speaker.stop()});
 function silence(){speaker.stop();audio.pause()}
 at('vStop').onclick=silence;audio.onplay=()=>speaker.stop();
 at('vAuto').onchange=silence;
 if(privateInput)at('vPrivate').onchange=e=>say(e.target.checked?'الإملاء على الجهاز فقط للجلسة دي.':initial);
 if(at('vConnect'))at('vConnect').onclick=()=>{close();notaAssistant.open('assistant')};
 if(at('vOnline'))at('vOnline').onchange=e=>{
  const cloud=e.target.checked;at('vExplain').hidden=!cloud;at('vHands').parentElement.hidden=cloud;
  at('vMode').textContent=cloud?'نموذج متصل':'أوامر محلية';at('vStart').hidden=cloud||!!latest;
  at('vSend').textContent=cloud?'إرسال للنموذج':'إرسال';
  if(at('vAttachLabel')){
   at('vAttachLabel').hidden=!cloud;at('vAttach').checked=false;at('vAttached').hidden=true;
   at('vAttach').onchange=ev=>{at('vAttached').hidden=!ev.target.checked;at('vAttached').textContent=plain(note)}
  }
 };
 const help=text=>{if(!live)return;at('vFix').open=true;at('micInfo').textContent=text};
 if(!Recognition)help(initial);
 at('vCopy').onclick=async()=>{
  const link=new URL('./',location.href).href;
  try{await navigator.clipboard.writeText(link);say('تم نسخ الرابط. الصقه في شريط عنوان Chrome.')}catch{say('انسخ الرابط وافتحه في Chrome '+link)}
 };
 at('vKeys').onclick=()=>{at('vFix').open=false;draft.focus();say('اضغط ميكروفون الكيبورد وابدأ الكلام.')};
 async function probe(){
  if(!navigator.mediaDevices?.getUserMedia||document.permissionsPolicy?.allowsFeature('microphone')===false||document.featurePolicy?.allowsFeature('microphone')===false){
   help('النافذة دي مش بتسمح باستخدام الميكروفون. افتح نوتة في متصفح مستقل.');return false
  }
  try{
   const stream=await navigator.mediaDevices.getUserMedia({audio:true});
   stream.getTracks().forEach(t=>t.stop());return true
  }catch(e){
   help(e.name==='NotFoundError'?'الجهاز مش شايف ميكروفون.':e.name==='NotReadableError'?'اقفل أي تطبيق تاني بيستخدم الميكروفون.':'الإذن مرفوض من النظام أو المتصفح. اتبع الخطوات دي وجرب تاني.');return false
  }
 }
 at('vProbe').onclick=async()=>{silence();mode('permission');const ok=await probe();mode();if(ok&&live)help(Recognition?'الميكروفون متاح. جرّب اتكلّم تاني.':'الميكروفون شغّال، لكن الإملاء مش متاح. استخدم الكيبورد.')};
 mic.onclick=async()=>{
  silence();
  if(!at('vPrivate')?.checked){
   mode('permission');say('بنتحقق من إذن الميكروفون…');
   const ok=await probe();if(!live)return;mode();
   if(!ok||document.hidden){say('تعذّر بدء الإملاء.');return}
  }
  at('vFix').open=false;
  silence();const before=draft.value.trim(),base=before?before+'\n':'';
  try{
   const r=recognizer=new Recognition();
   if(at('vPrivate')?.checked){
    r.processLocally=true;
    if(r.processLocally!==true){release();say('الإملاء على الجهاز مش مدعوم هنا.');return}
   }
   r.lang=at('vLang').value;r.interimResults=true;r.continuous=false;
   let message='';
   r.onresult=e=>{
    if(recognizer!==r)return;
    const words=Array.from(e.results,x=>x[0].transcript).join(' ').trim();
    draft.value=base+words;draft.scrollTop=draft.scrollHeight
   };
   r.onerror=e=>{
    if(recognizer!==r)return;
    message=({'language-not-supported':'اللغة مش متاحة للإملاء بالإعدادات دي. راجع حزمة اللغة على الجهاز أو جرّب لغة تانية.','not-allowed':'اسمح للمتصفح بالميكروفون من إعدادات الموقع.','audio-capture':'الميكروفون مش متاح. اقفل أي تطبيق بيستخدمه.',network:'تعذّر الاتصال بخدمة الإملاء. جرّب ميكروفون الكيبورد.','no-speech':'مسمعتش كلام. جرّب تاني.'})[e.error]||'الإملاء مش متاح دلوقتي. جرّب ميكروفون الكيبورد.';
    release();mode();say(message);help(message)
   };
   r.onend=()=>{
    if(recognizer!==r)return;
    clearTimeout(timer);recognizer=null;mode();
    if(!message&&draft.value.trim()!==before&&at('vHands').checked&&!at('vOnline')?.checked)return submit();
    say(message||(draft.value.trim()===before?'مسمعتش كلام. جرّب تاني.':'راجع الكلام واضغط إرسال أو «ملخّص ومهام».'))
   };
   mode('dictate');say('سامعك… اتكلّم ولما تخلص اضغط إنهاء الكلام.');
   r.start();timer=setTimeout(()=>{if(recognizer===r)finishBtn.click()},60000)
  }catch{release();mode();say(initial);help('تعذّر تشغيل الإملاء. جرّب ميكروفون الكيبورد.')}
 };
 finishBtn.onclick=()=>{
  try{if(recognizer)recognizer.stop();else if(recorder)recorder.stop()}catch{release();mode();say(initial)}
 };
 function showClip(file){
  if(!file?.size||file.size>20*1024*1024)return say('اختار ملف صوتي حجمه من ١ بايت لحد ٢٠ ميجابايت.');
  clearClip();blob=file;url=URL.createObjectURL(file);audio.src=url;at('vClip').hidden=false;
  say('اسمع الرسالة وراجعها قبل التفريغ.');audio.scrollIntoView({block:'nearest'})
 }
 if(groq){
  at('vForget').onclick=()=>{clearClip();say(initial)};
  at('vFile').onchange=e=>{const file=e.target.files[0];if(file){silence();showClip(file)}e.target.value=''};
  at('vRecord').onclick=async()=>{
   silence();mode('permission');say('في انتظار إذن الميكروفون…');
   try{
    const media=await navigator.mediaDevices.getUserMedia({audio:true});
    if(!live||document.hidden){media.getTracks().forEach(t=>t.stop());mode();return}
    stream=media;const m=recorder=new MediaRecorder(stream),parts=[];
    m.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
    m.onerror=()=>{if(recorder===m){release();mode();say('التسجيل فشل. جرّب اختيار ملف.')}};
    m.onstop=()=>{
     if(recorder!==m)return;
     const type=m.mimeType||'audio/webm';
     release();mode();showClip(new File(parts,'voice.'+(type.includes('mp4')?'mp4':type.includes('ogg')?'ogg':'webm'),{type}))
    };
    m.start(1000);timer=setTimeout(()=>{if(m.state==='recording')m.stop()},180000);mode('record');say('جاري تسجيل رسالة على الجهاز…')
   }catch{release();mode();say('التسجيل مش متاح. راجع إذن الميكروفون أو اختار ملف صوتي.')}
  };
  at('vTranscribe').onclick=()=>run(async signal=>{
   const text=await notaAssistant.transcribe(blob,blob.name,signal);
   if(!live||signal.aborted)return;
   if(!text?.trim())throw Error();
   draft.value=[draft.value.trim(),text].filter(Boolean).join('\n');clearClip();say('راجع التفريغ قبل إرسال النص.')
  })
 }
 async function run(fn){
  if(request)return;
  silence();mode('pending');say('جاري معالجة الطلب…');
  const c=request=new AbortController(),timeout=setTimeout(()=>c.abort(),65000);
  try{await fn(c.signal)}catch(e){say(c.signal.aborted?'اتوقف الطلب.':e.message||'تعذّر التفريغ. راجع الاتصال والملف وحدود حسابك.')}
  finally{clearTimeout(timeout);request=null;mode()}
 }
 at('vCancel').onclick=()=>request?.abort();

 function keep(text,actions=[],title=''){
  const tasks=[...new Set(actions.map(s=>s.trim()).filter(Boolean))].map(text=>({id:uid(),text,done:false}));
  if(!text.trim()&&!tasks.length)return say('ضيف كلام الأول.');
  close();
  if(editor.open){
   snapshot();if(tasks.length!==1||tasks[0].text!==text)edit.body=[edit.body,text].filter(Boolean).join('\n\n');
   edit.tasks.push(...tasks.filter(t=>!edit.tasks.some(x=>x.text===t.text)));
   if(tasks.length)edit.list=true
  }else{
   navigate('all');openEditor();
   Object.assign(edit,{title:title||text.split('\n')[0].replace(/^#+\s*/,'').slice(0,65)||'مهمة جديدة',body:text,tasks,list:!!tasks.length});
   if(edit.title===edit.body)edit.body=''
  }
  restoreFields();commit()
 }
 function show(input,reply,kind){
  latest={input,reply};draft.value='';at('vStart').hidden=true;
  const card=document.createElement('article');card.className='vCard';
  const body=reply.draft!==undefined?reply.draft:reply.text;
  card.innerHTML=`<div class="vQuestion" dir="auto">${esc(input)}</div>
   <div class="vBubble"><small>${esc(kind)}</small><div dir="auto">${esc(reply.text)}</div></div>
   <div class="vActions"><button class="a-link" data-listen>${icon('speaker',false,18)}اسمع الرد</button>
   <button class="a-link" data-save>${editor.open?'إضافة للملاحظة':reply.draft?'حفظ كملاحظة':'حفظ الرد'}</button>
   <button class="a-link" data-original>حفظ رسالتي</button></div>
   ${reply.actions?.length?'<small>المهام اللي هتتحفظ</small>'+reply.actions.map((x,i)=>`<label class="vCheck"><input type="checkbox" checked data-vtask="${i}"><span dir="auto">${esc(x)}</span></label>`).join(''):''}`;
  card.querySelector('[data-listen]').onclick=()=>play(reply.text);
  card.querySelector('[data-original]').onclick=()=>keep(input);
  card.querySelector('[data-save]').onclick=()=>{
   const tasks=Array.from(card.querySelectorAll('[data-vtask]:checked'),c=>reply.actions[+c.dataset.vtask]);
   keep(body,tasks,reply.meeting?'ملخّص · '+new Date().toLocaleDateString('ar-EG'):'')
  };
  for(const n of reply.results||[]){
   const b=document.createElement('button');b.className='pLine';b.textContent=titleOf(n);
   b.onclick=()=>{if(get(n.id)?.status!=='active')return say('الملاحظة مش موجودة.');close();if(editor.open)finish();openEditor(n.id)};
   card.append(b)
  }
  log.append(card);if(log.children.length>12)log.firstChild.remove();
  log.scrollTop=card.offsetTop;log.scrollIntoView({block:'nearest'});
  say('الرد جاهز.');if(at('vAuto').checked&&!document.hidden)play(reply.text)
 }
 function submit(brief=false){
  const input=draft.value.trim();if(!input){say('اتكلّم أو اكتب رسالة الأول.');draft.focus();return}
  silence();
  if(brief){
   const b=voiceKit.brief(input);
   return show(input,{text:b.body,actions:b.actions,meeting:true},'ملخّص محلي')
  }
  if(!at('vOnline')?.checked){
   const items=desk.active().filter(n=>!n.noMemory);
   return show(input,voiceKit.answer(input,items,note,dayKey(Date.now())),'نوتة · محلي')
  }
  if(notaAssistant.voiceProvider()!==provider)return say('الربط اتغيّر. اقفل الجلسة وافتحها تاني.');
  const extra=at('vAttach')?.checked?'\n\nنص مرفق للمراجعة\n'+plain(note):'';
  if(input.length+extra.length>20000)return say('النص طويل. اختصره أو الغِ إرفاق الملاحظة.');
  run(async signal=>{
   const text=await notaAssistant.voiceAsk([...turns,{role:'user',content:input+extra}],signal);
   if(!live||signal.aborted)return;
   turns.push({role:'user',content:input},{role:'assistant',content:text});if(turns.length>6)turns.splice(0,2);
   if(at('vAttach')){at('vAttach').checked=false;at('vAttached').hidden=true}
   show(input,{text},provider)
  })
 }
 at('vSend').onclick=()=>submit();at('vBrief').onclick=()=>submit(true);
 at('vKeep').onclick=()=>keep(draft.value.trim());
 for(const b of at('vStart').querySelectorAll('button'))b.onclick=()=>{draft.value=b.textContent;submit()};
});
desk.on('read',()=>{
 const {at,frame,button,dispose}=desk;
 const outline=pages.headings(edit.body),blocks=[];
 const lines=edit.body.slice(0,outline[0]?.start??edit.body.length).trim();
 const stack=[];
 outline.forEach((h,i)=>{
  const item={title:h.title,body:edit.body.slice(h.end,outline[i+1]?.start??edit.body.length).trim(),children:[],level:h.level};
  while(stack.length&&stack.at(-1).level>=h.level)stack.pop();
  (stack.at(-1)?.children||blocks).push(item);stack.push(item)
 });
 const renderBlock=b=>`<details open><summary>${esc(b.title)}</summary><div dir="auto">${esc(b.body)}</div>${b.children.map(renderBlock).join('')}</details>`;
 const toggle=open=>desk.pane.querySelectorAll('.vBook details').forEach(x=>x.open=open);
 frame('read',`<h3 dir="auto">${esc(titleOf(edit))}</h3><div class="vActions">${outline.length?button(()=>toggle(false),'طي الكل','','a-link')+button(()=>toggle(true),'فتح الكل','','a-link'):''}<button class="a-link" id="vListenBook">${icon('speaker')}اسمع الملاحظة</button><button class="a-link" id="vStopBook">إيقاف</button></div>
 <small id="vBookState" role="status"></small><div class="vBook"><div dir="auto">${esc(lines)}</div>${blocks.map(renderBlock).join('')}<div>${esc(edit.tasks.map(t=>(t.done?'☑ ':'☐ ')+t.text).join('\n'))}</div></div>`,'outline');
 const reader=voiceKit.player(s=>{if(at('vBookState'))at('vBookState').textContent=s});
 at('vListenBook').onclick=()=>reader.play(plain(edit),'ar-EG',1);at('vStopBook').onclick=reader.stop;dispose(reader.stop)
});

