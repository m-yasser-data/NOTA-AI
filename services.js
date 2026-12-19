'use strict';
// Google authorizes tools within NOTA. Site access stays private and is managed by the host.
const notaServices=(()=>{
 const defaultClient='';
 const nativeApp=location.origin==='https://appassets.androidplatform.net';
 let syncRequested=false;
 const dlg=$('#services'),find=id=>dlg.querySelector('#'+id);
 const logo=`<svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true"><path fill="#4285f4" d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.94c-.26 1.37-1.04 2.54-2.21 3.32v2.76h3.57c2.09-1.92 3.3-4.74 3.3-8.09Z"/><path fill="#34a853" d="M12 23c2.97 0 5.46-.98 7.3-2.66l-3.57-2.76A6.65 6.65 0 0 1 12 18.64c-2.86 0-5.28-1.93-6.15-4.53H2.17v2.85A11 11 0 0 0 12 23Z"/><path fill="#fbbc05" d="M5.85 14.11a6.6 6.6 0 0 1 0-4.22V7.04H2.17a11 11 0 0 0 0 9.92Z"/><path fill="#ea4335" d="M12 5.36c1.62 0 3.07.56 4.22 1.65l3.16-3.17A10.6 10.6 0 0 0 12 1a11 11 0 0 0-9.83 6.04l3.68 2.85A6.56 6.56 0 0 1 12 5.36Z"/></svg>`;
 $('#googleLogo').innerHTML=logo;
 const scopes={
  calendar:'https://www.googleapis.com/auth/calendar.events.owned',
  drive:'https://www.googleapis.com/auth/drive.file'
 };
 const scopeText={calendar:'تقويم Google · إدارة أحداث التقويمات اللي تملكها',drive:'Google Drive · الملفات اللي بتنشئها أو تختارها للتطبيق'};
 let auth=null,sdk=null,focusNote=null,form=null,screen=0,writing=false,returnMode='',apiId='';
 const previouslyAdded=new Set();
 const clientPattern=/^\d{5,}-[a-z0-9_-]+\.apps\.googleusercontent\.com$/i;
 const storeKey='nota.google.webClient';
 function deviceClient(){try{return apiId||localStorage.getItem(storeKey)||''}catch{return apiId}}
 function getClient(){return nativeApp?'':deviceClient()||defaultClient}
 function forgetClient(){
  if(linked())return err('افصل الحساب وألغِ الصلاحيات الأول.');
  auth=null;apiId='';
  try{localStorage.removeItem(storeKey)}catch{return err('راجع إعدادات تخزين الموقع في المتصفح.')}
  home()
 }
 function allowed(service){return !!(auth&&auth.until>Date.now()+15000&&auth.scopes.includes(scopes[service]))}
 function linked(){return !!(auth&&auth.until>Date.now()+15000)}
 function err(message){if(find('svError')){find('svError').textContent=message;find('svError').hidden=false;find('svError').scrollIntoView({block:'nearest'})}}
 function close(){
  if(writing)return;
  screen++;dlg.close();dlg.replaceChildren();focusNote=null;form=null
 }
 function frame(title,content,back=false){
  screen++;
  dlg.innerHTML=`<div class="a-head"><span class="svc-logo">${logo}</span><h2 id="svcTitle">${title}</h2>
    <button class="icon" data-s="close" aria-label="إغلاق">${icon('x')}</button></div>
    <div class="a-page">${content}<p id="svError" class="a-error" role="alert" hidden></p></div><div class="a-backbar"><button type="button" class="secondary" data-s="${back?'home':'close'}">رجوع</button></div>`;
  if(!dlg.open)dlg.showModal();
  dlg.querySelector('[data-s=close]').focus({preventScroll:true});dlg.querySelector('.a-page').scrollTop=0
 }
 function open(action,n){
  closePopup();hide(snack);drawer();focusNote=n||null;form=null;returnMode='';
  syncRequested=action==='cloud';
  if(syncRequested)return nativeApp?connect():syncScreen();
  if(action==='clock')return timerScreen();
  if(action==='schedule')return schedule();
  home()
 }
 function entry(action,ico,title,sub){
  return `<button class="sv-entry" data-s="${action}"><span>${icon(ico)}</span><span><b>${title}</b><small>${sub}</small></span></button>`
 }
 function home(){
  syncRequested=false;returnMode='';
  frame('خدمات Google',`<div class="sv-account">
   ${linked()?`<bdi>${esc(auth.email)}</bdi><div class="a-row"><button class="a-link" data-s="connect">إدارة الصلاحيات</button><button class="a-link danger" data-s="logout">فصل وإلغاء الوصول</button></div>`:
   `<p>${nativeApp?'المواعيد والنسخ اليدوية متاحة. الربط المباشر غير مفعّل في تطبيق Android.':'اربط حساب Google لإضافة مواعيد وحفظ نسخة احتياطية باختيارك.'}</p>
    <button class="sv-signin" data-s="connect">${logo}${nativeApp?'تفاصيل الربط':getClient()?'تسجيل الدخول باستخدام Google':'إعداد ربط Google'}</button>`}
   <p class="a-hint">الربط اختياري داخل التطبيق. مفيش نقل تلقائي لمحتوى الملاحظات.</p>
   ${linked()?'<p class="a-hint">الصلاحيات الحالية: '+Object.keys(scopes).filter(allowed).map(k=>esc(scopeText[k])).join(' · ')+'</p>':''}
   <p class="a-hint"><a rel="noreferrer noopener" href="https://myaccount.google.com/connections" target="_blank">راجع أو ألغِ أذونات NOTA من حساب Google</a> في أي وقت، حتى بعد انتهاء الجلسة.</p></div>
   ${editor.open||nativeApp?'':entry('sync','cloud','مزامنة Google Drive','دمج الملاحظات بين الأجهزة عند الطلب')}
   ${entry('calendar','calendar','تقويم Google','ميعاد وتذكير، أو ملف تقويم من غير ربط')}
   ${entry('timer','clock','الساعة والتركيز','مؤقّت داخل NOTA وفتح المنبّه لو مدعوم')}
   ${entry('drive','drive','Google Drive','نسخة احتياطية واسترجاع')}
   ${nativeApp?'':'<button class="a-link a-wide" data-s="config">إعدادات الربط للمطوّر</button>'}`)
 }
 function configure(){
  if(nativeApp)return connect();
  const origin=location.origin;
  frame('إعداد ربط Google',`<p class="a-lead">${getClient()?'معرّف الويب موجود بالفعل.':'أدخل معرّف تطبيق ويب علشان تفعّل الربط المباشر.'} لو بتدير مشروع Google، تأكد إن عنوان NOTA متسجّل ضمن <bdi>Authorized JavaScript origins</bdi> في مشروعك.</p>
   <div class="sv-origin"><code dir="ltr">${esc(origin)}</code><button class="icon" data-s="origin" aria-label="نسخ عنوان الموقع">${icon('copy')}</button></div>
   <form id="svConfig"><label class="a-field">معرّف العميل العام <bdi dir="ltr">Web Client ID</bdi>
   <input id="svId" class="field" dir="ltr" required autocomplete="off" spellcheck="false" maxlength="200" placeholder="…apps.googleusercontent.com" value="${esc(getClient())}"></label>
   <p class="a-hint">المعرّف العام بس. ما تدخلش كلمة السر أو Client Secret أو مفتاح API.</p>
   <button class="primary a-wide">حفظ على الجهاز ومتابعة</button></form>
   <details class="a-guide"><summary>${icon('book')}دليل إعداد Google خطوة بخطوة${icon('down')}</summary>
   <ol class="a-steps">
   <li>افتح <a href="https://console.cloud.google.com/auth/clients" rel="noreferrer noopener" target="_blank">Google Cloud</a> واختار مشروعك.</li>
   <li>فعّل الخدمات اللي هتستخدمها من <a href="https://console.cloud.google.com/apis/library" target="_blank" rel="noreferrer noopener">مكتبة Google</a>، زي Calendar API وDrive API.</li>
   <li>في Google Auth Platform اضبط بيانات التطبيق والصلاحيات. لو المشروع في وضع التجربة، ضيف حسابك لمستخدمي الاختبار. للنشر العام، سجّل صفحة الخصوصية العامة على نطاق تملكه وتحقق من النطاق، وقدم التطبيق للمراجعة إذا طلبت Google ذلك.</li>
   <li>من «العملاء» اختار «إنشاء عميل» ثم «تطبيق ويب» (Web application). سمّيه NOTA، أو اختار عميل ويب موجود.</li>
   <li>في «مصادر JavaScript المصرّح بها» (Authorized JavaScript origins) اختار «إضافة معرّف URI» والصق عنوان الموقع اللي فوق من غير شرطة في الآخر.</li>
   <li>سيب عناوين إعادة التوجيه فاضية لو بتنشئ عميل جديد. NOTA بيفتح تسجيل الدخول في نافذة منبثقة. اضغط «إنشاء» أو «حفظ».</li>
   <li>انسخ Client ID بس، والصقه هنا واحفظه. اختار الخدمات وسجّل الدخول وراجع الصلاحيات على Google.</li>
   </ol></details>
   ${deviceClient()?'<button class="a-link a-wide" data-s="forget">استخدام معرّف NOTA الأصلي وإنهاء الجلسة</button>':''}
   <button class="a-link a-wide" data-s="calendar">استخدم التقويم من غير ربط</button>`,true);
  find('svConfig').onsubmit=e=>{
   e.preventDefault();const id=find('svId').value.trim();
   if(!clientPattern.test(id))return err('استخدم معرّف تطبيق الويب اللي بينتهي بـ .apps.googleusercontent.com');
   if(id!==getClient()&&linked())return err('افصل الحساب وألغِ الوصول قبل تغيير معرّف العميل.');
   if(id!==getClient())auth=null;
   apiId=id===defaultClient?'':id;
   try{if(apiId)localStorage.setItem(storeKey,id);else localStorage.removeItem(storeKey)}catch{apiId=id}
   connect()
  }
 }
 function loadSdk(){
  if(nativeApp)return Promise.reject(Error('الربط داخل WebView غير متاح.'));
  if(window.google?.accounts?.oauth2)return Promise.resolve();
  if(sdk)return sdk;
  sdk=new Promise((resolve,reject)=>{
   const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.referrerPolicy='strict-origin';
   const fail=()=>{s.remove();sdk=null;reject(Error('تعذّر تحميل تسجيل الدخول. افتح NOTA في Chrome وراجع الإنترنت.'))};
   const timer=setTimeout(fail,15000);
   s.onload=()=>{clearTimeout(timer);window.google?.accounts?.oauth2?resolve():fail()};
   s.onerror=()=>{clearTimeout(timer);fail()};document.head.append(s)
  });return sdk
 }
 function connect(service){
  if(service)returnMode=service;
  if(nativeApp)return frame('ربط Google على Android',`<p class="a-lead">Google لا يسمح بتسجيل الدخول داخل متصفح مدمج في التطبيق. الربط الأصلي محتاج عميل Android مسجّل وربط آمن بالمتصفح الخارجي.</p>
   <p>لحد ما يتم تسجيل نسخة Android رسميًا، استخدم التقويم أو صدّر نسخة بنفسك. مش هنطلب كلمة سر أو مفتاح أو رمز حسابك.</p>
   <button class="secondary a-wide" data-s="calendar">تقويم Google أو ملف ‎.ics</button>
   <button class="secondary a-wide" data-s="backup">تنزيل نسخة محلية</button>
   <a class="secondary a-wide" href="https://drive.google.com/" target="_blank" rel="noopener noreferrer">فتح Google Drive</a>`,true);
  if(!getClient())return configure();
  frame('ربط حساب Google',`<p class="a-lead">اختار اللي تحتاجه فقط. التفويض بيتم على صفحة Google الرسمية، ومش بنطلب كلمة السر.</p>
   <div class="sv-scopes">${Object.entries(scopes).map(([id,scope])=>`<label class="a-option"><input type="checkbox" data-scope="${id}" ${allowed(id)||returnMode===id?'checked':''}><span>${scopeText[id]}</span></label>`).join('')}</div>
   <p class="a-hint">هنطلب بريد الحساب ومعرّفه عشان تعرف الحساب اللي بتتعامل معاه ومزامنته تكون منفصلة. التصريح مؤقت في الذاكرة فقط. أي رفع أو إضافة موعد محتاج موافقتك.</p>
   <p class="a-hint">الربط مش معناه اعتماد التطبيق من Google، وممكن Google يطلب مراجعة أو يرفضه لو إعدادات المشروع ناقصة.</p>
   <button class="sv-signin" data-s="loadLogin" id="svLogin">${logo}متابعة إلى Google</button>
   <button class="a-link a-wide" data-s="config">مراجعة معرّف التطبيق</button>`,true);
 }
 function prepareLogin(){
  if(!dlg.querySelector('[data-scope]:checked'))return err('اختار خدمة واحدة على الأقل.');
  const ticket=screen,btn=find('svLogin');
  // Do not load third-party sign-in code until explicitly requested.
  notaAssistant.lock();btn.disabled=true;btn.textContent='تحميل التفويض الرسمي…';
  loadSdk().then(()=>{if(ticket===screen){
   btn.disabled=false;btn.dataset.s='signin';btn.innerHTML=logo+'تأكيد وفتح نافذة Google'
  }}).catch(()=>{if(ticket===screen){btn.disabled=false;btn.textContent='إعادة المحاولة';err('تعذّر تحميل Google. جرّب من متصفح خارجي واتصال آمن.')}})
 }
 function logout(){
  const old=auth;auth=null;home();
  if(!old?.token)return;
  const ticket=screen;
  let finished=false;
  const done=ok=>{
   if(finished)return;finished=true;
   if(ticket!==screen)return;
   if(ok)toast('اتلغى السماح بالوصول عند Google.');
   else err('اتمسحت الجلسة من نوتة. إلغاء الوصول عند Google غير مؤكّد؛ استخدم رابط حساب Google لإلغائه.');
  };
  const timer=setTimeout(()=>done(false),8000);
  try{window.google.accounts.oauth2.revoke(old.token,r=>{clearTimeout(timer);done(r?.successful===true)})}
  catch{clearTimeout(timer);done(false)}
 }
 function signin(){
  if(nativeApp)return connect();
  const chosen=[...dlg.querySelectorAll('[data-scope]:checked')].map(x=>scopes[x.dataset.scope]);
  if(!chosen.length)return err('اختار خدمة واحدة على الأقل.');
  const ticket=screen;
  const login=find('svLogin');
  const fail=msg=>{if(screen===ticket){login.disabled=false;err(msg)}};
  try{
   const service=google.accounts.oauth2.initTokenClient({
    client_id:getClient(),scope:['openid','email',...chosen].join(' '),prompt:'consent select_account',include_granted_scopes:false,
    callback:async r=>{
     if(ticket!==screen)return;
     if(r.error||!r.access_token)return fail('ما تمّش الربط. راجع موافقة Google وإعدادات المشروع.');
     try{
      const granted=(r.scope||'').split(/\s+/).filter(scope=>Object.values(scopes).includes(scope));
      if(!granted.some(scope=>chosen.includes(scope)))return fail('لم تُمنح صلاحية للخدمات المختارة.');
      const info=await googleCall('https://openidconnect.googleapis.com/v1/userinfo',r.access_token);
      if(ticket!==screen)return;
      if(!info.email||!info.sub)return fail('محتاجين صلاحية عرض البريد علشان تعرف الحساب اللي هتستخدمه.');
      auth={email:info.email,id:info.sub,token:r.access_token,scopes:granted.filter(scope=>chosen.includes(scope)),until:Date.now()+Math.min(3600,Math.max(0,Number(r.expires_in)||0))*1000};
      if(returnMode==='drive'&&syncRequested)syncScreen();
      else if(returnMode==='drive')drive();
      else if(returnMode)schedule(returnMode);
      else home();
      if(returnMode&&!allowed(returnMode))err('الحساب متصل، بس الخدمة دي محتاجة صلاحية من Google.')
     }catch(e){fail(e.message)}
    },
    error_callback:()=>fail('نافذة Google اتقفلت أو المتصفح منعها. جرّب من Chrome واسمح بالنافذة المنبثقة.')
   });
   login.disabled=true;auth=null;service.requestAccessToken()
  }catch{fail('تعذّر بدء الربط. راجع معرّف العميل وعنوان الموقع عند Google.')}
 }
 async function googleCall(url,token,opts={}){
  const destination=new URL(url);
  if(destination.protocol!=='https:'||destination.username||destination.password||destination.port||!['www.googleapis.com','openidconnect.googleapis.com'].includes(destination.hostname))throw Error('وجهة Google غير مسموح بها.');
  const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),30000);
  try{
   const r=await fetch(url,{method:opts.method||(opts.body?'POST':'GET'),headers:{Authorization:'Bearer '+token,...(opts.body?{'Content-Type':opts.type||'application/json'}:{})},body:opts.body,cache:'no-store',redirect:'error',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
   if(!r.ok){
    if(r.status===401)auth=null;
    const errors={401:'انتهت صلاحية الربط. سجّل الدخول من جديد.',403:'راجع صلاحيات حسابك وتفعيل الخدمة في مشروع Google.',409:'الميعاد ده موجود بالفعل. راجع تقويمك.',429:'وصلت لحد الاستخدام. جرّب بعد شوية.'};
    throw new Error(errors[r.status]||'تعذّر تنفيذ الطلب. راجع الخدمة وإعدادات حسابك قبل المحاولة تاني.')
   }
   return await r.json()
  }catch(e){if(e instanceof TypeError||e.name==='AbortError'||e instanceof SyntaxError)throw Error('الاتصال اتقطع. راجع حسابك في Google قبل ما تكرر العملية.');throw e}
  finally{clearTimeout(timeout)}
 }
 async function writeOnce(id,perform,success){
  if(writing)return;
  if(previouslyAdded.has(id))return err('نفّذت العملية دي قبل كده في الجلسة دي.');
  writing=true;const buttons=dlg.querySelectorAll('button:enabled,input:enabled,select:enabled');
  buttons.forEach(el=>el.disabled=true);
  try{
   const result=await perform();
   if(!result?.id)throw Error('مفيش تأكيد من Google. راجع حسابك قبل ما تكرر العملية.');
   previouslyAdded.add(id);
   frame('تم الحفظ',`<div class="a-connected">${icon('check')}${success}</div><p class="a-hint"><bdi>${esc(auth?.email)}</bdi></p><button class="primary a-wide" data-s="close">تم</button>`)
  }catch(e){buttons.forEach(el=>el.disabled=false);err(e.message);if(!linked())dlg.querySelector('.a-page').insertAdjacentHTML('beforeend','<button class="a-link a-wide" data-s="connect">ربط الحساب</button>')}
  finally{writing=false}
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
 function schedule(kind='calendar'){
  form=form||draft();returnMode=kind;
  frame('موعد وتذكير',`<form id="svSchedule">
    <div class="a-row"><label for="svLabel">العنوان عند Google</label>${focusNote?.title?.trim()?'<button class="a-link" type="button" data-s="title">استخدم عنوان الملاحظة</button>':''}</div>
    <input id="svLabel" class="field" value="${esc(form.label)}" maxlength="160" required>
    <p class="a-hint">هنستخدم العنوان ده بس من غير محتوى الملاحظة. ممكن يظهر في الإشعارات.</p>
    <div class="sv-fields">
    <label class="a-field">التاريخ<input class="field" type="date" id="svDate" required value="${form.date}"></label>
    <label class="a-field">الوقت<input class="field" type="time" id="svTime" required value="${form.time}"></label>
    <label class="a-field">تذكير قبل<select class="field" id="svMinutes">${[0,5,10,15,30,60].map(x=>`<option value="${x}" ${x===form.minutes?'selected':''}>${x===0?'وقت الموعد':x===60?'ساعة':arNum(x)+' د'}</option>`).join('')}</select></label>
    <label class="a-field">المدة<select class="field" id="svLength">${[15,25,30,45,60,90].map(x=>`<option value="${x}" ${x===form.duration?'selected':''}>${arNum(x)} د</option>`).join('')}</select></label>
    </div>
    <p class="a-hint">${'بتوقيت جهازك · <bdi>'+esc(Intl.DateTimeFormat().resolvedOptions().timeZone)+'</bdi>'}</p>
    ${allowed(kind)?`<p class="a-hint">الحساب المتصل · <bdi>${esc(auth.email)}</bdi></p>
     <button type="submit" class="primary a-wide">حفظ في تقويم Google</button>`:
     `<button class="secondary a-wide" data-s="authorize" type="button">${getClient()?'ربط الحساب للحفظ المباشر':'إعداد الربط للحفظ المباشر'}</button>`}
    <button class="${allowed(kind)?'secondary':'primary'} a-wide" type="button" data-s="external">فتح الموعد في تقويم Google</button>
    <p class="a-hint">لو فتحت التقويم بنفسك، راجع التنبيه واضغط «حفظ» هناك. عنوان الموعد بيدخل في رابط التقويم، فاستخدم عنوانًا عامًا لو خاص.</p>
    <button class="a-link a-wide" type="button" data-s="ics">${icon('download',false,18)}تنزيل موعد بتنبيه (.ics)</button>
   </form>
   <button class="a-link a-wide" data-s="timer">${icon('clock',false,18)}الساعة ومؤقّت التركيز</button>`,true);
  const scheduleForm=find('svSchedule');
  scheduleForm.oninput=readFields;
  scheduleForm.onsubmit=e=>{e.preventDefault();submitSchedule(kind)}
 }
 function readFields(){
  if(!find('svLabel'))return;
  form.label=find('svLabel').value;form.date=find('svDate').value;
  if(find('svTime')){form.time=find('svTime').value;form.duration=+find('svLength').value;form.minutes=+find('svMinutes').value}
 }
 function submitSchedule(action){
  if(!find('svSchedule').reportValidity())return;
  readFields();
  const doc={...form,label:form.label.trim()};
  if(!doc.label)return err('اكتب عنوان للموعد الأول.');
  const {label,date,time,duration,minutes}=doc;
  const start=new Date(date+'T'+time),end=new Date(+start+duration*60000);
  if(!Number.isFinite(+start)||(localTime(start)!==date+'T'+time))return err('راجع الوقت والتاريخ.');
  if(start.getTime()<=Date.now())return err('اختار وقت لسه جاي.');
  if(action!=='external'&&start.getTime()-minutes*60000<=Date.now())return err('ميعاد التنبيه فات. قلّل وقت التذكير أو اختار موعد أبعد.');
  if(action==='ics')return download('NOTA-event.ics',ics({...doc,start,end}),'text/calendar;charset=utf-8');
  if(action==='external'){
   const params=new URLSearchParams({action:'TEMPLATE',text:label,dates:stamp(start)+'/'+stamp(end),trp:'false'});
   window.open('https://calendar.google.com/calendar/render?'+params,'_blank','noopener,noreferrer');return
  }
  if(!allowed(action))return connect(action);
  const id=[auth.id,action,label,date,time].join('|');
  const payload={summary:label,visibility:'private',start:{dateTime:start.toISOString()},end:{dateTime:end.toISOString()},reminders:{useDefault:false,overrides:[{method:'popup',minutes}]}};
  writeOnce(id,async()=>{
   const input=new TextEncoder().encode(id);
   const digest=await crypto.subtle.digest('SHA-256',input);
   payload.id=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
   return googleCall('https://www.googleapis.com/calendar/v3/calendars/primary/events',auth.token,{body:JSON.stringify(payload)})
  },'اتحفظ الموعد والتنبيه في تقويم Google')
 }
 function syncScreen(){
  if(nativeApp)return connect();
  returnMode='drive';syncRequested=true;
  if(editor.open)return frame('مزامنة Google Drive','<p>اقفل محرّر الملاحظة وافتح «ربط الخدمات» من القائمة الرئيسية علشان تزامن كل ملاحظاتك.</p>',true);
  let last=0;try{last=JSON.parse(localStorage.getItem('nota.sync.1.'+auth?.id))?.at}catch{}
  frame('مزامنة Google Drive',`<div class="d-safe">${icon('cloud',false,34)}<strong>ملاحظاتك على أجهزتك</strong>
    <p>بنحدّث ملف NOTA-Sync.json على حسابك. اضغط مزامنة هنا، وكرّرها على جهازك التاني بنفس الحساب.</p></div>
    <p class="a-hint">هنشارك ملاحظاتك وتصنيفاتك والأهداف والأرشيف والسلة في ملف غير مشفّر. بنستبعد الأمثلة والخزنة والفضفضة والمرفقات والمفاتيح وإصدارات آلة الزمن.</p>
    <p class="a-hint">لو اتغيّرت نفس الملاحظة على جهازين هنحتفظ بالنسختين. الحذف النهائي بيشيلها من ملف المزامنة، ونسختها على جهاز تاني بتروح للسلة لما تزامنه.</p>
    ${allowed('drive')?`<p class="a-hint"><bdi>${esc(auth.email)}</bdi> · ${last?'آخر مزامنة '+when(last):'أول مزامنة على الجهاز'}</p><label class="a-option"><input type="checkbox" id="svShareConsent">أوافق على رفع ودمج البيانات الموضحة أعلاه في حسابي.</label><button class="primary a-wide" data-s="syncNow">${icon('cloud')}مزامنة الآن</button>`:
    '<button class="primary a-wide" data-s="authorize">ربط حساب Google Drive</button>'}`,true)
 }
 async function doSync(){
  if(writing)return;
  if(!allowed('drive'))return connect('drive');
  if(!find('svShareConsent')?.checked)return err('راجع البيانات اللي هتتزامن ووافق على مشاركتها الأول.');
  if(failed||editor.open)return err('احفظ التعديلات على جهازك الأول.');
  writing=true;const btns=dlg.querySelectorAll('button:enabled');btns.forEach(el=>el.disabled=true);
  const now=dlg.querySelector('[data-s=syncNow]');now.textContent='جاري المزامنة…';
  try{
   const r=await cloud.run(auth,googleCall);
   frame('تمت المزامنة',`<div class="a-connected">${icon('check')}اتحدّث ملف ملاحظاتك على Drive</div>
    <p>اترفع ${arNum(r.uploads)} · اتنزّل ${arNum(r.downloads)}</p>
    ${r.conflicts?`<p>احتفظنا بنسخة إضافية من ${arNum(r.conflicts)} بسبب تعديلات من الجهازين.</p>`:''}
    <button class="primary a-wide" data-s="close">تم</button>`)
  }catch(e){if(!linked())syncScreen();else{btns.forEach(el=>el.disabled=false);now.textContent='مزامنة الآن'}err(e.message)}
  finally{writing=false}
 }
 function drive(){
  if(nativeApp)return connect();
  syncRequested=false;
  returnMode='drive';
  frame('نسخة على Google Drive',`<div class="a-info">${icon('drive')}<span>هترفع نسخة JSON من ${arNum(db.notes.length)} ملاحظة، بما فيها الأهداف والأرشيف والسلة. الملف غير مشفّر ومش بيشمل المرفقات أو الخزنة أو مفتاح API أو جلسات التفكير المؤقتة.</span></div>
   <p class="a-hint">تقدر تنزّل الملف من Drive وتسترجعه من الإعدادات. الرفع مرة واحدة بعد موافقتك.</p>
   ${allowed('drive')?`<bdi>${esc(auth.email)}</bdi>
    <label class="a-option"><input type="checkbox" id="svShareConsent">أوافق على رفع النسخة الموضحة أعلاه، وهي غير مشفّرة داخل الملف.</label><button class="primary a-wide" data-s="upload">رفع نسخة الآن</button>
    ${editor.open?'': '<button class="secondary a-wide" data-s="restoreDrive">استرجاع نسخة من Drive</button>'}`:'<button class="primary a-wide" data-s="authorize">ربط Google Drive</button>'}
   <button class="a-link a-wide" data-s="backup">نزّل نسخة على الجهاز</button>`,true)
 }
 async function restoreDrive(){
  if(editor.open)return;
  if(!allowed('drive'))return connect('drive');
  frame('استرجاع من Drive','<p role="status">بندوّر على النسخ اللي أنشأتها من نوتة…</p>',true);
  const ticket=screen,url='https://www.googleapis.com/drive/v3/files';
  const params=new URLSearchParams({q:"trashed = false and mimeType = 'application/json' and name contains 'NOTA-' and 'me' in owners",fields:'files(id,name,size,modifiedTime)',orderBy:'modifiedTime desc',pageSize:'100'});
  try{
   const res=await googleCall(url+'?'+params,auth.token);
   if(ticket!==screen)return;
   const list=res.files.filter(x=>/^NOTA-\d{4}-\d\d-\d\dT\d\d-\d\d\.json$/.test(x.name)&&x.size>0&&x.size<=4900000).slice(0,20);
   frame('استرجاع من Drive','<p class="a-hint">هنعرض أحدث ٢٠ نسخة عادية من نوتة. اختار نسخة للمراجعة. الاستيراد بيضيف الملاحظات المختلفة وبيسيب الحالية زي ما هي.</p>'+
    (list.map((f,i)=>`<button class="sv-entry" data-restore="${i}">${icon('download')}<span><b dir="ltr">${esc(f.name)}</b><small>${arNum(Math.ceil(f.size/1024))} كيلوبايت</small></span></button>`).join('')||'<p>مفيش نسخ احتياطية متاحة هنا. ملف المزامنة منفصل.</p>')+'<button class="a-link a-wide" data-s="drive">النسخ الاحتياطي</button>',true);
   const current=screen;
   for(const btn of dlg.querySelectorAll('[data-restore]'))btn.onclick=async e=>{
    e.stopPropagation();const file=list[Number(btn.dataset.restore)];
    if(!allowed('drive'))return connect('drive');
    btn.disabled=true;
    try{
     const data=await googleCall(url+'/'+encodeURIComponent(file.id)+'?alt=media',auth.token);
     if(current!==screen)return;
     try{merged(data)}catch{throw Error('الملف مش نسخة صالحة من نوتة. جرّب نسخة تانية.')}
     close();reviewImport(data)
    }catch(e){if(current===screen){btn.disabled=false;err(e.message)}}
   }
  }catch(e){if(ticket===screen){drive();err(e.message)}}
 }
 function upload(){
  if(!allowed('drive'))return connect('drive');
  if(!find('svShareConsent')?.checked)return err('وافق على رفع النسخة بعد مراجعة البيانات المشمولة.');
  const data=JSON.stringify(backupData()),boundary='nota'+uid();
  if(new Blob([data]).size>4900000)return err('حجم النسخة كبير، نزّلها على الجهاز وارفعها من تطبيق Drive.');
  const name='NOTA-'+localTime(new Date()).replace(':','-')+'.json';
  const body='--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify({name,mimeType:'application/json'})+'\r\n--'+boundary+'\r\nContent-Type: application/json\r\n\r\n'+data+'\r\n--'+boundary+'--\r\n';
  writeOnce(auth.id+'|'+name,()=>googleCall('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id',auth.token,{body,type:'multipart/related; boundary='+boundary}),'اترفعت النسخة على Google Drive')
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
    <p class="a-hint">سيب NOTA مفتوح والصوت شغّال عشان تسمع نهاية المؤقّت. للتنبيه والشاشة مقفولة استخدم التقويم أو منبّه الجهاز.</p>
    <button class="a-link a-wide" data-s="calendar">إضافة تذكير للتقويم</button>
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
  const action=e.target.closest('[data-s]')?.dataset.s;
  if(writing)return;
  switch(action){
   case 'close':close();break;
   case 'home':home();break;
   case 'config':configure();break;
   case 'forget':forgetClient();break;
   case 'origin':{
    const button=e.target.closest('[data-s]');
    if(!navigator.clipboard)return err('انسخ العنوان الظاهر يدويًا.');
    navigator.clipboard.writeText(location.origin).then(()=>{
     button.innerHTML=icon('check');button.setAttribute('aria-label','تم النسخ')
    }).catch(()=>err('انسخ العنوان الظاهر يدويًا.'));break
   }
   case 'connect':connect();break;
   case 'authorize':connect(returnMode);break;
   case 'loadLogin':prepareLogin();break;
   case 'signin':signin();break;
   case 'logout':logout();break;
   case 'calendar':readFields();schedule(action);break;
   case 'drive':drive();break;
   case 'sync':syncScreen();break;
   case 'syncNow':doSync();break;
   case 'upload':upload();break;
   case 'restoreDrive':restoreDrive();break;
   case 'backup':exportBackup();break;
   case 'title':find('svLabel').value=focusNote.title.trim().slice(0,160);readFields();break;
   case 'ics':case 'external':submitSchedule(action);break;
   case 'timer':timerScreen();break;
   case 'stop':stopTimer();timerScreen();break
  }
 };
 window.addEventListener('pagehide',()=>{auth=null;if(dlg.open&&!writing)close()});
 return {open,connected:()=>linked(),outlookFile:doc=>download('NOTA-Outlook.ics',ics(doc),'text/calendar;charset=utf-8')}
})();

