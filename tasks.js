'use strict';
const taskHub=(()=>{
 const {at,button,frame,close,error,pane}=desk;
 const {priorities,periods,info,parse,fields}=taskKit;
 const inbox='صندوق المهام';
 const groups={open:'المفتوحة',today:'النهارده',late:'متأخرة',next:'القادمة',unscheduled:'بدون موعد',done:'المنجزة'};
 const option=(id,name,selected)=>`<option value="${esc(id)}" ${id===selected?'selected':''}>${esc(name)}</option>`;
 const active=()=>db.notes.filter(n=>n.status==='active');
 const dateOf=(n,t)=>t.due||n.planDay||n.due||'';
 const isLate=(d,t)=>d&&(d<dayKey(Date.now())||d===dayKey(Date.now())&&t.at&&new Date(d+'T'+t.at)<new Date());
 function entries(){
  const seen=new Set(),out=[];
  const notes=active().sort((a,b)=>Number(!!a.planDay)-Number(!!b.planDay));
  for(const n of notes)for(const t of n.tasks){
   if(!t.text.trim()||t.id&&seen.has(t.id))continue;
   if(t.id)seen.add(t.id);
   const d=dateOf(n,t);
   out.push({n,t,d,late:isLate(d,t)})
  }
  return out
 }
 function refresh(n){
  n.sample=false;n.updated=Date.now();save();render();
  return !failed
 }
 function write(t,project,name){
  let n=project==='new'?null:project?get(project):active().find(x=>x.title===inbox&&x.list);
  if(project&&project!=='new'&&n?.status!=='active')return null;
  if(!n){
   n={...fresh(),title:project==='new'?name:inbox,color:'sky',list:true};
   db.notes.unshift(n)
  }else timeline.put(n,true);
  n.list=true;n.tasks.push(t);refresh(n);return n
 }
 let tab='open',filter='',project='',label='',sort='due',level='',last='';
 function board(msg=''){
  const rows=entries(),today=dayKey(Date.now());
  const completed=rows.flatMap(r=>(r.t.log||[]).map(when=>({...r,when})));
  const subsets={
   open:rows.filter(r=>!r.t.done),today:rows.filter(r=>!r.t.done&&r.d===today),late:rows.filter(r=>!r.t.done&&r.late),
   next:rows.filter(r=>!r.t.done&&r.d>today),unscheduled:rows.filter(r=>!r.t.done&&!r.d),
   done:[...rows.filter(r=>r.t.done),...completed].sort((a,b)=>(b.when||b.t.doneAt||0)-(a.when||a.t.doneAt||0))
  };
  const labels=[...new Set(rows.flatMap(r=>r.t.labels||[]))],projects=active().filter(n=>n.list||n.tasks.length);
  if(project&&!projects.some(n=>n.id===project))project='';
  if(label&&!labels.includes(label))label='';
  const menu=Object.keys(groups).map(k=>`<button aria-pressed="${tab===k}" data-tabkey="${k}">${groups[k]} <b>${arNum(subsets[k].length)}</b></button>`).join('');
  frame('taskHub',`<form id="qForm"><div class="qRow"><input class="field" id="qName" placeholder="مثلاً مراجعة العرض بكرة ٩:٠٠ #شغل" aria-label="إضافة مهمة سريعة" maxlength="650" autocomplete="off">
   <button class="primary" type="submit" aria-label="إضافة سريعة">${icon('plus',false,19)}إضافة</button></div>
   <div class="qRow qHelp"><small id="qHint" role="status"></small><button type="button" id="qMore" class="a-link">تفاصيل المهمة</button></div></form>
   <div class="qTabs">${menu}</div>
   <div class="qRow"><input id="qSearch" class="field" type="search" aria-label="بحث في المهام" placeholder="بحث في المهام" value="${esc(filter)}">
   <button id="qFilter" class="secondary" aria-expanded="${!!(label||level||project||sort!=='due')}">${icon('sort',false,17)}تصفية</button></div>
   <div id="qFilters" class="d-pair" ${!label&&!level&&!project&&sort==='due'?'hidden':''}>
   <select class="field" id="qProject" aria-label="القائمة">${option('','كل القوائم',project)+projects.map(n=>option(n.id,titleOf(n),project)).join('')}</select>
   <select class="field" id="qLabel" aria-label="الوسم">${option('','كل الوسوم',label)+labels.map(x=>option(x,'#'+x,label)).join('')}</select>
   <select class="field" id="qLevel" aria-label="تصفية بالأولوية">${option('','كل الأولويات',level)+priorities.map((x,i)=>option(String(i),x,level)).join('')}</select>
   <select class="field" id="qSort" aria-label="ترتيب المهام">${option('due','الأقرب أولًا',sort)+option('priority','الأولوية أولًا',sort)+option('name','حسب الاسم',sort)}</select>
   <button class="a-link" id="qReset">مسح الفلاتر</button></div>
   <p id="qMsg" role="status" class="d-muted">${esc(failed?'تعذّر حفظ البيانات على الجهاز.':msg)}</p>
   <div id="qList"></div>`,'');
  const quick=at('qName');
  const hint=()=>{const x=parse(quick.value);at('qHint').textContent=(project?titleOf(get(project)):inbox)+(info(x)?' · '+info(x):'')};
  quick.oninput=hint;hint();
  function created(n,t){
   if(!n)return error('القائمة اتغيّرت. افتح مهامي من جديد.');
   tab='open';filter=level=label='';project=n.id===project?project:'';
   last=t.id;board('اتضافت في «'+titleOf(n)+'».')
  }
  at('qForm').onsubmit=e=>{
   e.preventDefault();const t={...parse(quick.value),id:uid(),done:false};
   if(!t.text)return error('اكتب اسم المهمة. تقدر تستخدم «تفاصيل المهمة» لكتابة الاسم زي ما هو.');
   created(write(t,project),t)
  };
  at('qMore').onclick=()=>details(null,null,parse(quick.value),created);
  pane.querySelectorAll('[data-tabkey]').forEach(b=>b.onclick=()=>{tab=b.dataset.tabkey;last='';board()});
  at('qFilter').onclick=e=>{at('qFilters').hidden=!at('qFilters').hidden;e.currentTarget.setAttribute('aria-expanded',String(!at('qFilters').hidden))};
  at('qReset').onclick=()=>{project=label=level=filter='';sort='due';board()};
  function list(){
   filter=at('qSearch').value;project=at('qProject').value;label=at('qLabel').value;sort=at('qSort').value;level=at('qLevel').value;hint();
   const items=subsets[tab].filter(({n,t})=>(!project||project===n.id)&&(!label||t.labels?.includes(label))&&(!level||+level===(t.priority||0))&&
    normalized([t.text,t.detail,info(t),...(t.steps||[]).map(x=>x.text),titleOf(n)].join(' ')).includes(normalized(filter.trim())));
   const byDue=(a,b)=>(a.d||'z').localeCompare(b.d||'z')||(a.t.at||'z').localeCompare(b.t.at||'z');
   const byPriority=(a,b)=>(a.t.priority||5)-(b.t.priority||5);
   if(tab!=='done')items.sort((a,b)=>sort==='priority'?byPriority(a,b)||byDue(a,b):sort==='name'?a.t.text.localeCompare(b.t.text,'ar'):byDue(a,b)||byPriority(a,b));
   at('qList').innerHTML=items.map(({n,t,d,late,when},i)=>{
    const done=t.done||when;
    const meta=when?'تم التكرار يوم '+new Date(when).toLocaleDateString('ar-EG'):info({...t,due:d});
    return `<div class="qItem ${done?'qDone':''} ${late&&!done?'qLate':''} ${last===t.id?'qNew':''}" data-q="${i}" data-p="${t.priority||0}">
     <button class="qTick" role="checkbox" aria-checked="${!!done}" ${when?'disabled':''} aria-label="${esc(t.text.slice(0,65))}">${check(!!done)}</button>
     <button class="qText"><strong dir="auto">${esc(t.text)}</strong><small>${esc(titleOf(n).slice(0,58))}${meta?' · '+esc(meta):''}</small></button>
     ${!done?'<button class="icon qDelay" title="تأجيل لبكرة" aria-label="تأجيل لبكرة">'+icon('calendar',false,18)+'</button>':''}</div>`
   }).join('')||`<div class="qBlank">${icon('tasks',false,32)}<strong>${rows.length?'مفيش مهام هنا':'كل قوائمك في مكان واحد'}</strong><small>${rows.length?'جرّب عرض تاني أو غيّر الفلاتر.':'اكتب أول مهمة فوق، أو افتح التفاصيل عشان تنشئ قائمة مشروع.'}</small></div>`;
   at('qList').onclick=e=>{
    const el=e.target.closest('[data-q]');if(!el)return;
    const {n,t}=items[+el.dataset.q];
    if(n!==get(n.id))return board('القائمة اتحدّثت. جرّب تاني.');
    if(e.target.closest('.qText'))return details(n,t);
    timeline.put(n,true);last='';
    if(e.target.closest('.qTick')){
     setDone(t,!t.done);mirrorTask(n,t);refresh(n);
     board(t.repeat&&!t.done?'الموعد الجاي '+t.due:t.done?'تمت المهمة.':'رجعت المهمة للمفتوحة.')
    }else if(e.target.closest('.qDelay')){
     t.due=parse('بكرة').due;delete t.anchor;refresh(n);board('اتأجلت لبكرة.')
    }
   }
  }
  for(const key of ['qSearch','qProject','qLabel','qLevel','qSort'])at(key).oninput=list;
  list();if(last){at('qList').querySelector('.qNew')?.scrollIntoView({block:'nearest'});last=''}
 }

 function details(n,task,initial={},onCreate=null,editing=false){
  const t=task||initial,steps=clone(t.steps||[]);
  const exit=editing?close:()=>board();
  frame('taskDetail',`<form id="qDetail">
   <label>اسم المهمة<input class="field" id="qTitle" dir="auto" required value="${esc(t.text)}"></label>
   ${!task?`<label>مكان الحفظ<select id="qTarget" class="field">${option('',inbox,project)+option('new','إنشاء قائمة مشروع جديدة',project)+active().map(x=>option(x.id,titleOf(x),project)).join('')}</select></label>
   <input class="field" id="qNew" placeholder="اسم قائمة المشروع" aria-label="اسم قائمة المشروع" maxlength="120" hidden>`:''}
   <div class="d-pair"><label>الموعد<input class="field" id="qDue" type="date" min="1000-01-01" max="9999-12-31" value="${esc(t.due||'')}"></label>
   <label>الساعة<input class="field" type="time" id="qTime" value="${esc(t.at||'')}"></label>
   <label>الأولوية<select class="field" id="qPriority">${priorities.map((p,i)=>option(i,p,t.priority||0)).join('')}</select></label>
   <label>التكرار<select class="field" id="qRepeat">${option('','مرة واحدة',t.repeat)+Object.entries(periods).map(([k,p])=>option(k,k==='work'?'الأحد للخميس':p,t.repeat)).join('')}</select></label></div>
   <label class="vCheck"><input type="checkbox" id="qAlert" ${t.alert?'checked':''}>فكّرني داخل نوتة في الميعاد</label>
   <small>التذكير بيظهر جوّه التطبيق وهو مفتوح أو أول ما ترجع. التكرار بيتقدّم موعد واحد بعد كل إنجاز.</small>
   <div class="d-pair"><label>وسوم<input class="field" id="qTags" placeholder="شغل، متجر" value="${esc((t.labels||[]).join('، '))}"></label>
   <label>تفاصيل<input class="field" id="qDesc" maxlength="3000" dir="auto" value="${esc(t.detail||'')}"></label></div>
   <div class="qRow"><strong>خطوات فرعية</strong><button type="button" id="qAdd" class="a-link">${icon('plus',false,16)}خطوة جديدة</button></div>
   <div id="qSteps"></div>
   <div class="qRow"><button class="primary" type="submit">حفظ المهمة</button>
   ${task&&!editing?button(()=>{close();openEditor(n.id)},'فتح القائمة','note','a-link'):''}
   ${task?'<button type="button" class="a-link danger" id="qDelete">حذف المهمة</button>':''}</div>
   <div id="qConfirm" hidden>تأكيد حذف المهمة وخطواتها؟ <button type="button" class="secondary" id="qAgree">تأكيد الحذف</button></div>
  </form>`,exit,task?'تفاصيل المهمة':'مهمة جديدة');
  if(!task)at('qTarget').onchange=e=>{at('qNew').hidden=e.target.value!=='new';if(!at('qNew').hidden)at('qNew').focus()};
  const paint=()=>{
   at('qSteps').innerHTML=steps.map((x,i)=>`<div class="qRow"><input type="checkbox" aria-label="إنجاز الخطوة ${i+1}" ${x.done?'checked':''}><input type="text" class="field" dir="auto" aria-label="الخطوة ${i+1}" value="${esc(x.text)}" maxlength="500"><button type="button" class="icon" aria-label="مسح الخطوة ${i+1}">${icon('x',false,17)}</button></div>`).join('');
   [...at('qSteps').children].forEach((el,i)=>{
    const [c,b,x]=el.children;c.onchange=()=>steps[i].done=c.checked;b.oninput=()=>steps[i].text=b.value;
    b.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();at('qAdd').click()}};
    x.onclick=()=>{steps.splice(i,1);paint()}
   })
  };
  paint();at('qAdd').onclick=()=>{
   if(steps.length>=100)return error('كل مهمة ليها لحد ١٠٠ خطوة.');
   steps.push({text:'',done:false});paint();at('qSteps').lastElementChild.children[1].focus()
  };
  function change(value){
   if(!editing&&get(n.id)!==n||!n.tasks.includes(task))return error('القائمة اتغيّرت، افتحها تاني.');
   if(editing)snapshot();else timeline.put(n,true);
   n.tasks.splice(n.tasks.indexOf(task),1,...(value?[value]:[]));
   if(!n.tasks.length)n.list=false;
   if(editing){close();restoreFields();commit()}else{refresh(n);board(value?'اتحفظت التعديلات.':'اتحذفت المهمة.')}
  }
  if(task){
   at('qDelete').onclick=()=>{at('qConfirm').hidden=false;at('qAgree').focus()};
   at('qAgree').onclick=()=>change(null)
  }
  at('qDetail').onsubmit=e=>{
   e.preventDefault();
   const val=id=>at(id).value.trim(),text=val('qTitle'),due=val('qDue'),time=val('qTime'),repeat=val('qRepeat'),alert=at('qAlert').checked;
   if(!text)return error('اكتب اسم المهمة.');
   if(!due&&(time||repeat||alert))return error('اختار يوم للمهمة.');
   if(alert&&!time)return error('حدّد ساعة التذكير.');
   const labels=val('qTags').split(/[،,#]+/).map(x=>x.trim()).filter(Boolean);
   if(labels.length>12||labels.some(l=>l.length>32))return error('اختار لحد ١٢ وسم، كل واحد ٣٢ حرف بالكتير.');
   const data={id:t.id||uid(),text,done:!!t.done,doneAt:t.doneAt||0,...fields({buy:t.buy,due,at:time,priority:+val('qPriority'),repeat,labels,detail:val('qDesc'),steps,alert,log:t.log,anchor:due===t.due&&repeat===t.repeat?t.anchor:null})};
   if(task)return change(data);
   const target=val('qTarget'),name=val('qNew');if(target==='new'&&!name)return error('اكتب اسم القائمة.');
   onCreate(write(data,target,name),data)
  }
 }
 function reminders(){
  const banner=$('#taskAlerts');if(!banner)return;
  const now=new Date();
  const rows=entries(),day=dayKey(+now);
  if(!$('#homeBanner').hidden){
   const date=$('#homeDate'),hour=now.getHours();
   if(date.dateTime!==day){
    date.dateTime=day;date.textContent=now.toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'});
   }
   $('#greeting').textContent=hour>=5&&hour<12?'صباح الخير':hour>=12||hour<2?'مساء الخير':'أهلاً بيك';
   $('#todayCount').textContent=arNum(rows.filter(({d,t})=>!t.done&&d===day).length);
  }
  const due=rows.filter(({t})=>t.alert&&!t.done&&t.due&&t.at&&new Date(t.due+'T'+t.at)<=now);
  banner.hidden=!due.length;
  if(due.length)banner.textContent='تذكير · '+due[0].t.text.slice(0,60)+(due.length>1?' · و'+arNum(due.length-1)+' كمان':'');
  banner.onclick=()=>{reset();tab='late';desk.show('dueHub')}
 }
 function reset(){tab='open';project=label=filter=level=last='';sort='due'}
 desk.on('taskHub',()=>{reset();board()});
 desk.on('todayHub',()=>{reset();tab='today';board()});
 desk.on('dueHub',()=>board());
 setInterval(reminders,30000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)reminders()});
 window.refreshTaskAlerts=reminders;reminders();return {details,reminders}
})();

