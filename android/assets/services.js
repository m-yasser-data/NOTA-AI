'use strict';
// Local utilities only: no accounts, network calls, or background synchronization.
const notaServices=(()=>{
 const dlg=$('#services'),find=id=>dlg.querySelector('#'+id);
 let focusNote=null,form=null;
 // Remove obsolete OAuth configuration and sync bookkeeping, not notes or local backups.
 try{for(let i=localStorage.length-1;i>=0;i--){const key=localStorage.key(i);if(key==='nota.google.webClient'||key?.startsWith('nota.sync.1.'))localStorage.removeItem(key)}}catch{}
 function err(message){if(find('svError')){find('svError').textContent=message;find('svError').hidden=false;find('svError').scrollIntoView({block:'nearest'})}}
 function close(){
  dlg.close();dlg.replaceChildren();focusNote=null;form=null
 }
 function frame(title,content,back=false){
  
  dlg.innerHTML=`<div class="a-head"><span class="svc-logo">${icon('clock')}</span><h2 id="svcTitle">${title}</h2>
    <button class="icon" data-s="close" aria-label="إغلاق">${icon('x')}</button></div>
    <div class="a-page">${content}<p id="svError" class="a-error" role="alert" hidden></p></div><div class="a-backbar"><button type="button" class="secondary" data-s="close">رجوع</button></div>`;
  if(!dlg.open)dlg.showModal();
  dlg.querySelector('[data-s=close]').focus({preventScroll:true});dlg.querySelector('.a-page').scrollTop=0
 }
 function open(action,n){
  closePopup();hide(snack);drawer();focusNote=n||null;form=null;
  if(action==='clock')return timerScreen();
  if(action==='schedule')return schedule();
 }
 function localTime(t){return new Date(t.getTime()-t.getTimezoneOffset()*60000).toISOString().slice(0,16)}
 function stamp(t){return t.toISOString().replace(/\.\d+Z/,'Z').replace(/[-:]/g,'')}
 function ics(doc){
  const clean=doc.label.replace(/\\/g,'\\\\').replace(/([;,])/g,'\\$1').replace(/[\r\n]+/g,' ');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//NOTA//Goals//AR','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:'+uid()+'@nota','DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(doc.start),'DTEND:'+stamp(doc.end),'SUMMARY:'+clean,'CLASS:PRIVATE','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-PT'+doc.minutes+'M','DESCRIPTION:'+clean,'END:VALARM','END:VEVENT','END:VCALENDAR'];
  const utf=new TextEncoder();
  return lines.map(l=>{
   let line='',out='';
   for(const c of l){if(utf.encode(line+c).length>73){out+=line+'\r\n';line=' '}line+=c}
   return out+line
  }).join('\r\n')+'\r\n'
 }
 function draft(){
  const t=new Date(Math.ceil((Date.now()+3600000)/900000)*900000);
  return {label:focusNote?.goal?'وقت لهدفي':'موعد من NOTA',date:localTime(t).slice(0,10),time:localTime(t).slice(11),minutes:10,duration:30}
 }
 function schedule(){
  form=form||draft();
  frame('موعد وتذكير',`<form id="svSchedule">
    <div class="a-row"><label for="svLabel">عنوان الموعد</label>${focusNote?.title?.trim()?'<button class="a-link" type="button" data-s="title">استخدم عنوان الملاحظة</button>':''}</div>
    <input id="svLabel" class="field" value="${esc(form.label)}" maxlength="160" required>
    <p class="a-hint">هنستخدم العنوان ده بس من غير محتوى الملاحظة. ممكن يظهر في الإشعارات.</p>
    <div class="sv-fields">
    <label class="a-field">التاريخ<input class="field" type="date" id="svDate" required value="${form.date}"></label>
    <label class="a-field">الوقت<input class="field" type="time" id="svTime" required value="${form.time}"></label>
    <label class="a-field">تذكير قبل<select class="field" id="svMinutes">${[0,5,10,15,30,60].map(x=>`<option value="${x}" ${x===form.minutes?'selected':''}>${x===0?'وقت الموعد':x===60?'ساعة':arNum(x)+' د'}</option>`).join('')}</select></label>
    <label class="a-field">المدة<select class="field" id="svLength">${[15,25,30,45,60,90].map(x=>`<option value="${x}" ${x===form.duration?'selected':''}>${arNum(x)} د</option>`).join('')}</select></label>
    </div>
    <p class="a-hint">${'بتوقيت جهازك · <bdi>'+esc(Intl.DateTimeFormat().resolvedOptions().timeZone)+'</bdi>'}</p>
    <button class="primary a-wide" type="submit">${icon('download',false,18)} تنزيل موعد بتنبيه (.ics)</button>
    <p class="a-hint">ملف محلي على جهازك. افتحه في تطبيق التقويم اللي تختاره واضبط التذكير هناك. نوتة لا ترسل الموعد لأي حساب.</p>
   </form>
   <button class="a-link a-wide" data-s="timer">${icon('clock',false,18)}الساعة ومؤقّت التركيز</button>`,true);
  const scheduleForm=find('svSchedule');
  scheduleForm.oninput=readFields;
  scheduleForm.onsubmit=e=>{e.preventDefault();submitSchedule()}
 }
 function readFields(){
  if(!find('svLabel'))return;
  form.label=find('svLabel').value;form.date=find('svDate').value;
  if(find('svTime')){form.time=find('svTime').value;form.duration=+find('svLength').value;form.minutes=+find('svMinutes').value}
 }
 function submitSchedule(){
  if(!find('svSchedule').reportValidity())return;
  readFields();
  const doc={...form,label:form.label.trim()};
  if(!doc.label)return err('اكتب عنوان للموعد الأول.');
  const {label,date,time,duration,minutes}=doc;
  const start=new Date(date+'T'+time),end=new Date(+start+duration*60000);
  if(!Number.isFinite(+start)||(localTime(start)!==date+'T'+time))return err('راجع الوقت والتاريخ.');
  if(start.getTime()<=Date.now())return err('اختار وقت لسه جاي.');
  if(start.getTime()-minutes*60000<=Date.now())return err('ميعاد التنبيه فات. قلّل وقت التذكير أو اختار موعد أبعد.');
  return download('NOTA-event.ics',ics({...doc,start,end}),'text/calendar;charset=utf-8');
 }
 let endAt=0,interval=0,audio=null,muted=false;
 const clock=$('#runningClock');
 function timerScreen(){
  const android=/Android/i.test(navigator.userAgent);
  frame('الساعة والتركيز',`<div id="svCounter" class="sv-counter" dir="ltr">25:00</div>
    ${endAt?'<button class="secondary a-wide" data-s="stop">إيقاف المؤقّت</button>':
    `<form id="timerForm"><label class="a-field">مدة التركيز بالدقايق<input id="svDuration" class="field" type="number" inputmode="numeric" min="1" max="180" value="25" required></label>
     <button class="primary a-wide">بدء المؤقّت</button></form>`}
    <label class="d-row"><input id="muteTimer" type="checkbox" ${muted?'checked':''}>كتم صوت نهاية المؤقّت</label>
    <p class="a-hint">سيب NOTA مفتوح والصوت شغّال عشان تسمع نهاية المؤقّت. للتنبيه والشاشة مقفولة استخدم منبّه الجهاز.</p>
    <button class="a-link a-wide" data-s="calendar">تنزيل ملف موعد</button>
    ${android?'<a class="secondary sv-clock-link" href="intent:#Intent;action=android.intent.action.SHOW_ALARMS;end">فتح تطبيق الساعة لو مدعوم</a><p class="a-hint">اضبط المنبّه بنفسك في الساعة. لو المتصفح ما فتحهاش، افتحها من قائمة التطبيقات.</p>':''}`,true);
  find('muteTimer').onchange=e=>muted=e.target.checked;
  if(endAt){tick();return}
  find('svDuration').oninput=()=>{find('svCounter').textContent=String(Math.min(180,Math.max(0,Number(find('svDuration').value)||0))).padStart(2,'0')+':00'};
  find('timerForm').onsubmit=e=>{
   e.preventDefault();
   try{audio=audio||new AudioContext();audio.resume().catch(()=>{})}catch{}
   endAt=Date.now()+Number(find('svDuration').value)*60000;
   interval=setInterval(tick,500);timerScreen()
  }
 }
 function tick(){
  const left=Math.max(0,Math.ceil((endAt-Date.now())/1000));
  const display=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');
  clock.textContent=display;clock.hidden=false;
  if($('#quietClock'))$('#quietClock').textContent=display;
  if(find('svCounter'))find('svCounter').textContent=display;
  if(!left){
   stopTimer();
   if(audio&&!muted)for(const t of [0,.33,.66]){
    const beep=audio.createOscillator(),gain=audio.createGain(),start=audio.currentTime+t;
    beep.frequency.value=740;gain.gain.setValueAtTime(.13,start);gain.gain.exponentialRampToValueAtTime(.001,start+.28);
    beep.connect(gain);gain.connect(audio.destination);beep.start(start);beep.stop(start+.3)
   }
   if(find('svCounter'))timerScreen();
   toast('وقت التركيز خلص. خد استراحة صغيرة.')
  }
 }
 function stopTimer(){endAt=0;clearInterval(interval);clock.hidden=true;if($('#quietClock'))$('#quietClock').innerHTML=icon('clock')+' مؤقّت'}
 dlg.oncancel=e=>{e.preventDefault();close()};
 dlg.onclick=e=>{
  e.stopPropagation();
  switch(e.target.closest('[data-s]')?.dataset.s){
   case 'close':close();break;
   case 'calendar':schedule();break;
   case 'title':find('svLabel').value=focusNote.title.trim().slice(0,160);readFields();break;
   case 'timer':timerScreen();break;
   case 'stop':stopTimer();timerScreen();break
  }
 };
 return {open};
})();
