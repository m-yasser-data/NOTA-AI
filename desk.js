'use strict';
const desk=(()=>{
 const pane=$('#desk'),at=id=>pane.querySelector('#'+id);
 const names={shop:'المشتريات',stores:'حسابات المتاجر',taskHub:'مهامي',taskDetail:'تفاصيل المهمة',map:'خريطة الأفكار',draw:'مساحة الرسم',voice:'كلّم نوتة',read:'قراءة الملاحظة',calendar:'تقويم الملاحظات',tree:'الصفحات الفرعية',outline:'فهرس الملاحظة',commands:'أوامر الكتابة',templates:'مكتبة القوالب',references:'روابط الملاحظة',templateFlag:'قالب من ملاحظاتي',tools:'أدوات نوتة',links:'ربط الخدمات',memory:'الذاكرة الذكية',week:'تقرير الأسبوع',day:'خطّط لي يومي',vent:'مساحة الفضفضة',history:'آلة الزمن',vault:'الخزنة الخاصة',quiet:'وضع الهدوء',smartSearch:'البحث الذكي',local:'تحليل على الجهاز',media:'الصوت والصور'};
 const icons={shop:'tasks',stores:'plug',taskHub:'tasks',taskDetail:'tasks',map:'memory',draw:'pen',voice:'mic',read:'book',calendar:'calendar',tree:'relation',outline:'list',commands:'pen',templates:'templates',references:'relation',templateFlag:'templates',tools:'spark',links:'plug',memory:'memory',week:'stats',day:'rise',vent:'talk',history:'rewind',vault:'lock',quiet:'leaf',smartSearch:'search',local:'spark',media:'clip'};
 let origin=null,screen='',cleanup=null,serial=0;
 const events=new Map();
 const on=(k,f)=>events.set(k,f);
 const bind=(label,fn)=>{const key='f'+(++serial);on(key,fn);return key};
 const fmt=(ts,opts={day:'numeric',month:'short',hour:'numeric',minute:'2-digit'})=>new Date(ts).toLocaleString('ar-EG',opts);
 const button=(action,text,i='',cls='secondary',extra='')=>`<button type="button" class="${cls}" data-d="${typeof action==='function'?bind(text,action):action}" ${extra}>${i?icon(i,false,18):''}${esc(text)}</button>`;
 const tile=(action,title,body,i,clr='lilac',graphic='')=>`<button type="button" class="d-tile" data-d="${typeof action==='function'?bind(title,action):action}">${graphic||`<span class="d-symbol" style="background:var(--${clr})">${icon(i,false,22)}</span>`}<span><strong dir="auto">${esc(title)}</strong>${body?`<small>${esc(body)}</small>`:''}</span><i>${icon('down',false,17)}</i></button>`;
 const tip=(text,i='lock')=>`<div class="d-tip">${icon(i,false,18)}<span>${esc(text)}</span></div>`;
 const error=msg=>{if(at('dErr')){at('dErr').hidden=false;at('dErr').textContent=msg;at('dErr').scrollIntoView({block:'nearest'})}};
 const active=()=>db.notes.filter(n=>n.status==='active'&&!n.sample).sort((a,b)=>b.updated-a.updated);
 const row=(...items)=>'<div class="d-row">'+items.join('')+'</div>';
 const openNote=n=>{if(!n)return error('الملاحظة مش موجودة.');close();if(editor.open)finish();openEditor(n.id)};
 const noteButton=(n,fn,hint)=>tile(fn,titleOf(n).slice(0,92),hint||when(n.updated),n.goal?'flag':'note',n.color==='blank'?'sky':n.color);
 function frame(mode,content,back='tools',title=''){
  screen=mode;pane.dataset.mode=mode;
  pane.innerHTML=`<div class="a-head"><span class="a-mark">${icon(icons[mode]||'spark')}</span><h2 id="deskTitle">${esc(title||names[mode])}</h2>${back?button(back,'رجوع','','a-link'):''}<button class="icon" aria-label="إغلاق" data-d="close">${icon('x')}</button></div>
    <div class="a-page">${content}<p class="danger" role="alert" hidden id="dErr"></p></div>`;
  if(!pane.open)pane.showModal();
  pane.querySelector('[data-d=close]').focus({preventScroll:true});pane.querySelector('.a-page').scrollTop=0;
  for(const name of [...events.keys()])if(/^f\d+$/.test(name)&&!pane.querySelector('[data-d="'+name+'"]'))events.delete(name)
 }
 function close(){
  cleanup?.();cleanup=null;origin=null;screen='';pane.close();pane.replaceChildren();
  for(const k of [...events.keys()])if(/^f\d+$/.test(k))events.delete(k)
 }
 function show(mode,n){drawer();closePopup();hide(snack);if(pane.open)close();origin=n||null;go(mode)}
 function go(mode){if(cleanup){cleanup();cleanup=null}events.get(mode)?.()}
 on('close',close);
 on('tools',()=>frame('tools',`<div class="d-local">${icon('spark',false,18)} على جهازك · من غير API</div><div class="d-grid">${[
  ['taskHub','قوائم ومواعيد وتكرار','lilac'],['map','استكشف الروابط بين ملاحظاتك','mint'],['draw','ارسم بإصبعك أو بالقلم','peach'],['voice','اتكلم واسمع الرد','sky'],['day','رتّب أولوياتك','yellow'],['memory','اربط الأفكار المتشابهة','lilac'],['week','تابع إنجازاتك','mint'],['vent','جلسة مؤقتة','pink'],['vault','ملاحظات مشفّرة','sky'],['history','استرجع إصدار قديم','peach'],['quiet','اكتب من غير تشتيت','mint'],['smartSearch','دوّر بكلمات قريبة','lilac']
 ].map(([a,h,c])=>tile(a,names[a],h,icons[a],c)).join('')}</div>`+tile('links','ربط الخدمات','المزامنة والمشاركة والاستيراد','plug','sky'),''));
 on('quiet',()=>{close();if(!editor.open)openEditor();quietMode();$('#title').focus()});
 on('smartSearch',()=>{close();navigate('all');query.focus();toast('جرّب «فلوس» للميزانية أو «سفر» للرحلات.')});
 function memory(n=origin,ready=null){
  const off=!!db.memoryOff;
  const toggle=()=>{db.memoryOff=!off;engine.clear();save();memory(n)};
  if(off){frame('memory',tip('الذاكرة متوقفة. مفيش اقتراحات هتظهر لحد ما تشغّلها.')+button(toggle,'تشغيل الذاكرة','spark','primary'),origin?'':'tools');return}
  if(!n){
   const items=db.notes.filter(n=>n.status==='active').sort((a,b)=>b.updated-a.updated);
   frame('memory','<p>اختار ملاحظة عشان تشوف الأفكار المرتبطة بيها.</p><input id="memSearch" class="field" placeholder="دوّر في ملاحظاتك" aria-label="بحث في الذاكرة"><div id="memList"></div>'+row(button(toggle,'إيقاف الذاكرة','','a-link'),button(()=>{engine.clear();db.notes.forEach(x=>delete x.links);save();memory()},'مسح الروابط وإعادة الفهرسة','','a-link')));
   const paint=()=>{
    const q=at('memSearch').value.trim();
    at('memList').innerHTML=items.filter(x=>!q||engine.score(x,q)>0).slice(0,80).map(x=>noteButton(x,()=>memory(x),x.noMemory?'مستبعدة من الاقتراحات':tag(x.tag)?.name)).join('')||'<p>مفيش ملاحظات مطابقة.</p>'
   };at('memSearch').oninput=paint;paint();return
  }
  const update=fn=>{fn();if(editor.open)commit();else{n.updated=Date.now();save()}memory(n)};
  if(ready===null&&!n.noMemory&&db.notes.length>=60&&window.Worker){
   const items=db.notes.filter(x=>x.status==='active'&&!x.noMemory);
   let worker,timer;
   const release=()=>{worker?.terminate();clearTimeout(timer)};
   const finish=result=>{
    release();
    if(!pane.open||screen!=='memory'||cleanup!==release)return;
    cleanup=null;
    if(!editor.open&&get(n.id)!==n)return memory(null);
    memory(n,result||engine.related(n,db.notes))
   };
   cleanup=release;
   frame('memory','<p role="status">بنراجع الروابط على جهازك…</p>',origin?'':'tools');
   try{
    worker=new Worker('./memory-worker.js');
    worker.onmessage=e=>finish(e.data.map(r=>({...r,x:get(r.id)})).filter(r=>r.x&&!r.x.noMemory&&r.x.status==='active'));
    worker.onerror=()=>finish(null);timer=setTimeout(()=>finish(null),8000);
    worker.postMessage({items,focus:n,tags:db.tags,phases:Object.entries(stages).map(([k,v])=>[k,v.label])})
   }catch{finish(null)}
   return
  }
  const rec=n.noMemory?[]:ready||engine.related(n,db.notes);
  const related=rec.map(({x,why,link})=>'<div class="d-related">'+noteButton(x,()=>openNote(get(x.id)),why||'رابط مثبت')+row(...[['pin',link==='pin'?'إلغاء التثبيت':'تثبيت الرابط'],['ignore','تجاهل']].map(([a,label])=>button(()=>update(()=>{n.links=n.links||{};n.links[x.id]=link===a?'':a}),label,'','a-link')) )+'</div>').join('');
  frame('memory',`<h3 dir="auto">${esc(titleOf(n))}</h3><p class="d-muted">${n.noMemory?'الملاحظة مستبعدة من الذاكرة.':rec.length?'أفكار قريبة والكلمات اللي ربطت بينها':'مفيش تشابه واضح لسه. جرّب تضيف تفاصيل أو تصنيف.'}</p>`+related+
   tip('الاقتراحات بتعتمد على الكلمات والتصنيفات والمعاني القريبة. الخزنة والفضفضة برّه الذاكرة.')+
   row(button(()=>update(()=>{n.noMemory=!n.noMemory;engine.clear()}),n.noMemory?'إدخال في الذاكرة':'استبعاد من الذاكرة','','a-link'),n.links?button(()=>update(()=>delete n.links),'إعادة ضبط الروابط','','a-link'):''),origin?'':()=>memory(null))
 }
 on('memory',()=>memory());
 function history(n=origin){
  if(!n){
   const ids=new Set(timeline.read().map(s=>s.id)),items=db.notes.filter(x=>x.status!=='trash'&&ids.has(x.id)).sort((a,b)=>b.updated-a.updated);
   frame('history','<p>اختار ملاحظة لمراجعة إصداراتها.</p>'+(items.map(x=>noteButton(x,()=>history(x))).join('')||'<p class="d-muted">هتلاقي أول إصدار بعد حفظ ملاحظة.</p>')+tip('إصدارات محلية، بحد أقصى ١٨ إصدار لكل ملاحظة ضمن مساحة مشتركة محدودة.'));return
  }
  const versions=timeline.versions(n);
  const preview=v=>{
   const {stamp,...fields}=v;
   const restore=copy=>{
    if(!copy&&n!==edit&&get(n.id)!==n)return error('الملاحظة اتغيّرت. افتحها تاني.');
    if(copy){const x={...fresh(),...fields,tasks:fields.tasks.map(t=>({text:t.text,done:t.done}))};db.notes.unshift(x);save();render();return openNote(x)}
    if(timeline.put(n,true)===false)return error('تعذّر حفظ الإصدار الحالي. احفظ القديم كنسخة منفصلة.');
    if(editor.open)snapshot();
    Object.assign(n,fields,{updated:Date.now(),sample:false});
    if(!editor.open)for(const t of n.tasks)mirrorTask(n,t);
    close();if(editor.open){restoreFields();commit()}else{save();render()}
    if(!failed)toast('رجّعنا الإصدار اللي اخترته')
   };
   const current=plain(n),old=plain(v),same=old===current;
   frame('history',`<p>${fmt(stamp)}</p><div class="d-preview" dir="auto">${esc(old)}</div>
    ${same?'<p class="d-muted">النص مطابق للإصدار الحالي.</p>':`<details><summary>قارن مع النص الحالي</summary><div class="d-preview" dir="auto">${esc(current)}</div></details>`}`+
    row(button(()=>restore(false),'استرجاع الإصدار','rewind','primary'),button(()=>restore(true),'حفظ كنسخة','copy')),()=>history(n))
  };
  frame('history',`<h3 dir="auto">${esc(titleOf(n))}</h3><p class="d-muted">قبل الاسترجاع هنحتفظ بالنص الحالي.</p>`+
   (editor.open?button(()=>{if(!meaningful(n))return error('اكتب حاجة الأول.');timeline.put(n,true);history(n)},'احفظ إصدار دلوقتي','plus'):'')+
   (versions.map((v,i)=>tile(()=>preview(v),'إصدار '+arNum(versions.length-i)+' · '+fmt(v.stamp),plain(v).replace(/\n/g,' · ').slice(0,88),'rewind','peach')).join('')||'<p class="d-muted">مفيش إصدارات سابقة لسه.</p>')+tip('بنحتفظ بحد أقصى ١٨ إصدار لكل ملاحظة على الجهاز، والأقدم بيتشال لما مساحة السجل تتملي. الحذف النهائي أو النقل للخزنة بيمسح سجل الملاحظة.'),origin?'':()=>history(null))
 }
 on('history',()=>history());
 function report(offset=0){
  const end=new Date();end.setHours(0,0,0,0);end.setDate(end.getDate()+1-offset*7);
  const start=new Date(end);start.setDate(start.getDate()-7);
  const within=t=>t>=+start&&t<+end,short=d=>fmt(d,{day:'numeric',month:'short'});
  const notes=db.notes.filter(n=>!n.sample&&n.status!=='trash'),tasks=new Map();
  for(const n of notes)for(const [i,t] of n.tasks.entries())if(t.text.trim())tasks.set(t.id||n.id+'-'+i,{...t,active:n.status==='active',due:t.due||n.due});
  const made=notes.filter(n=>within(n.created)),done=[...tasks.values()].filter(t=>t.done&&within(t.doneAt));
  for(const t of tasks.values())for(const doneAt of t.log||[])if(within(doneAt))done.push({...t,doneAt});
  const goals=notes.filter(n=>n.goal==='achieved'&&within(n.achievedAt)),pending=[...tasks.values()].filter(t=>!t.done&&t.active);
  const days=Array.from({length:7},(_,i)=>{const dt=new Date(start);dt.setDate(dt.getDate()+i);return {day:fmt(dt,{weekday:'short'}),count:[...made.map(n=>n.created),...done.map(t=>t.doneAt),...goals.map(n=>n.achievedAt)].filter(t=>dayKey(t)===dayKey(dt)).length}});
  const peak=Math.max(...days.map(x=>x.count)),best=days.find(x=>x.count===peak);
  const late=pending.filter(t=>t.due&&t.due<dayKey(Date.now())).length;
  frame('week',row(button(()=>report(offset+1),'السابق','','a-link'),'<strong>'+short(start)+' – '+short(+end-1)+'</strong>',offset?button(()=>report(offset-1),'التالي','','a-link'):'<small>آخر ٧ أيام</small>')+
   `<div class="d-stats">${[[made.length,'ملاحظات جديدة','lilac'],[done.length,'مهام مكتملة','mint'],[goals.length,'أهداف اتحقّقت','yellow']].map(([num,label,c])=>`<div style="background:var(--${c})"><strong>${arNum(num)}</strong>${label}</div>`).join('')}</div>
   <h3>النشاط اليومي</h3><div class="d-bars">${days.map(x=>`<div><small>${arNum(x.count)}</small><span style="height:${Math.max(4,x.count*72/(peak||1))}px"></span>${x.day}</div>`).join('')}</div>
   ${peak?'<p>أعلى نشاط يوم '+best.day+' · '+arNum(peak)+'</p>':'<p>لسه مفيش نشاط مسجّل في الفترة دي.</p>'}
   ${done.length?'<h3>من اللي خلّصته</h3>'+done.slice(0,5).map(t=>`<p dir="auto">✓ ${esc(t.text)}</p>`).join(''):''}
   <p class="d-muted">الأمثلة والسلة والخزنة خارج التقرير. بنحسب الإنجازات اللي اتسجّلت بعد التحديث.</p>
   <h3>دلوقتي</h3><p>${arNum(pending.length)} مهام مفتوحة · ${arNum(late)} متأخرة</p>`+
   tip(late?'ابدأ بأقرب مهمة فات ميعادها وحدّد لها وقت جديد.':pending.length?'جرّب تخصّص ١٥ دقيقة لأول مهمة مفتوحة.':'فكّر في خطوة صغيرة لهدف جديد.','rise')+button('day','خطّط لي يومي','rise','primary a-wide'))
 }
 on('week',()=>report());
 function vent(){
  frame('vent',tip('الردود أسئلة محلية حسب كلماتك. مفيش حفظ أو إرسال، وقفل النافذة بيمسح الجلسة.')+
    `<div id="messages" aria-live="polite"><p>خد وقتك. إيه اللي واخد مساحة من تفكيرك؟</p></div>
    ${row(...['محتاج أفضفض','نفسي أهدى','محتار في قرار'].map(t=>button(()=>reply(t),t,'','d-chip')))}
    <form id="thoughtForm"><textarea class="field" dir="auto" id="thought" aria-label="فضفض براحتك" autocomplete="off" spellcheck="false" rows="3" required maxlength="4000" placeholder="اكتب اللي في بالك…"></textarea>
    ${row(button('close','امسح واقفل','trash','a-link'),'<button class="primary">كمّل</button>')}</form>`,'');
  const counts=new Map();
  function reply(raw){
   const text=raw.trim();if(!text)return;
   const categories=[
    [/محتار|اختار|قرار|اختيار|متردد/,['إيه أهم حاجة بالنسبالك في الاختيار ده؟','لو جرّبت اختيار واحد ليوم بس، هتجرّب إيه؟','إيه المعلومة اللي لو عرفتها هتسهّل القرار؟']],
    [/مش لاحق|شغل|مذاكر|متراكم|واجب|ضغط/,['لما الحاجات تتزاحم، البداية بتبقى أصعب. إيه اللي ينفع يتأجّل؟','لو قدامك عشر دقايق، إيه أصغر خطوة تخفّف الحمل؟','مين ممكن يشاركك في جزء من ده؟']],
    [/قلق|مخنوق|خايف|اهدي|توتر|متوتر/,['خد لحظة وسمّي ٣ حاجات شايفها حواليك. إيه أكتر فكرة بتقلقك دلوقتي؟','إيه الجزء اللي تقدر تتحكم فيه ولو بنسبة صغيرة؟','تحب تاخد دقيقة هدوء ولا تكمّل كلام؟']],
    [/زعل|زعلان|مضايق|حزين|وحيد|لوحدي|وحشني/,['واضح إن الموضوع تقيل عليك. إيه اللي كنت محتاج تسمعه وقتها؟','مين الشخص اللي بترتاح لما تتكلم معاه؟','إيه اللي محتاجه لنفسك دلوقتي؟']],
    [/فرح|مبسوط|سعيد|نجحت/,['إيه أكتر تفصيلة حابب تفتكرها من اللحظة دي؟','إيه اللي تحب تكرّره تاني؟']],
    [/.*/,['احكي براحتك، إيه اللي حصل؟','إيه أكتر جزء لسه شاغل بالك؟','كنت تتمنى إيه يحصل بشكل مختلف؟','إيه حاجة صغيرة محتاجها دلوقتي؟','تحب تبدأ منين؟']]
   ];
   const k=categories.findIndex(([re])=>re.test(normalized(text))),list=categories[k][1],idx=counts.get(k)||0;counts.set(k,idx+1);
   at('messages').insertAdjacentHTML('beforeend',`<p class="mine" dir="auto">${esc(text)}</p><p>${esc(list[idx%list.length])}</p>`);
   at('thought').value='';at('thought').focus();const area=pane.querySelector('.a-page');area.scrollTop=area.scrollHeight
  }
  at('thoughtForm').onsubmit=e=>{e.preventDefault();reply(at('thought').value)}
 }
 on('vent',vent);
 function analyze(){
  if(!edit||!meaningful(edit))return frame('local','<p>اكتب نص في ملاحظتك الأول.</p>','');
  const info=engine.analyze(edit.body||plain(edit)),cat=db.tags.find(t=>t.name===info.category);
  const use=fn=>{snapshot();fn();close();restoreFields();commit()};
  frame('local',tip('تحليل خفيف على معالج جهازك. مفيش بيانات بتتبعت للخارج.','spark')+
   (info.name?tile(()=>use(()=>edit.title=info.name),'استخدام العنوان المقترح',info.name,'pen','yellow'):'')+
   (cat?tile(()=>use(()=>edit.tag=cat.id),'استخدام التصنيف',cat.name,'tag','mint'):'')+
   (info.abstract?'<h3>أهم الجمل</h3><div class="d-preview" dir="auto">'+esc(info.abstract)+'</div>'+button(()=>use(()=>edit.body=[edit.body,info.abstract].filter(Boolean).join('\n\n')),'إضافة الملخّص في الآخر','plus'):'')+
   (info.tasks.length?tile(()=>use(()=>{edit.list=true;for(const text of info.tasks)if(!edit.tasks.some(t=>t.text===text))edit.tasks.push({text,done:false,id:uid()})}),'إضافة المهام المقترحة · '+arNum(info.tasks.length),info.tasks.join(' • '),'tasks','sky'):'<p class="d-muted">مفيش مهام واضحة في النص.</p>'),'')
 }
 on('local',analyze);
 pane.onclick=e=>{e.stopPropagation();const el=e.target.closest('[data-d]');if(!el)return;const a=el.dataset.d;if(/^f\d+$/.test(a))events.get(a)?.();else go(a)};
 pane.oncancel=e=>{e.preventDefault();close()};
 window.addEventListener('pagehide',()=>{if(pane.open)close()});
 return {show,close,frame,at,on,fmt,button,tile,tip,error,active,row,pane,go,get source(){return origin},dispose:fn=>cleanup=fn}
})();

desk.on('goalGuide',()=>{
 const {at,close,frame,tip,error}=desk;
 if(!edit||!isStage(edit.goal))return close();
 const prefix='الدافع — ',lines=edit.body.split('\n');
 const index=lines.findIndex(line=>line.startsWith(prefix));
 const why=index<0?'':lines[index].slice(prefix.length);
 const next=edit.tasks.find(t=>!t.done&&t.text.trim());
 frame('day',tip('هنضيف الدافع في نص الهدف. أول خطوة هتظهر في قائمة المهام وتقدر تختارها في خطة يومك.','flag')+
  `<form id="goalGuide">
   <label class="a-field">إيه اللي مشجّعك؟<input class="field" id="whyGoal" dir="auto" value="${esc(why)}" placeholder="نفسي أجرّب حاجة جديدة"></label>
   <label class="a-field">إيه أصغر خطوة تقدر تعملها؟<input class="field" id="smallStep" dir="auto" value="${esc(next?.text||'')}" placeholder="أخصّص ١٠ دقايق النهارده"></label>
   <button class="primary a-wide">حفظ في الهدف</button></form>`,'','الدافع وأول خطوة');
 at('goalGuide').onsubmit=e=>{
  e.preventDefault();
  const motive=at('whyGoal').value.trim(),step=at('smallStep').value.trim();
  if(!motive&&!step)return error('اكتب دافع أو خطوة صغيرة.');
  snapshot();
  if(motive){
   if(index<0)lines.unshift(prefix+motive);else lines[index]=prefix+motive;
   edit.body=lines.join('\n').trimEnd()
  }
  if(step&&step!==next?.text){
   if(next)next.text=step;else edit.tasks.unshift({text:step,id:uid(),done:false});
   edit.list=true
  }
  close();restoreFields();commit()
 }
});
