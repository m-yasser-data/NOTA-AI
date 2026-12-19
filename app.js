'use strict';
const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const uid=()=>Array.from(crypto.getRandomValues(new Uint32Array(3)),n=>n.toString(36)).join('');
const clone=v=>JSON.parse(JSON.stringify(v));
const colors={blank:'أبيض',lilac:'بنفسجي',yellow:'أصفر',mint:'نعناعي',peach:'خوخي',sky:'أزرق',pink:'وردي'};
const swatches={blank:'#ffffff',lilac:'#d1bfff',yellow:'#ffe38b',mint:'#a8ebcf',peach:'#ffc299',sky:'#acd6ff',pink:'#ffbad6'};
const pics={none:'بدون رسمة',planner:'نتيجة',bulb:'فكرة',books:'كتب',bag:'تسوق',plane:'طائرة ورق',mug:'قهوة'};
const dots=['#9566ed','#4c9ff6','#f9af39','#3eba90','#f17f99','#f08d51','#8290aa'];
const layouts={all:'ملاحظاتي',favorite:'المفضلة',archive:'الأرشيف',trash:'سلة المهملات'};
const sorts={recent:'آخر تعديل',created:'تاريخ الإنشاء',name:'حسب العنوان',old:'الأقدم أولًا'};
const editor=$('#editor'),panel=$('#panel'),popup=$('#popup'),snack=$('#toast'),board=$('#board'),query=$('#query');
const arNum=n=>Number(n).toLocaleString('ar-EG');
const key='nota.data.1',prefsKey='nota.options.1';

let page='all',prefs={dark:true,view:'grid',sort:'recent',size:1},db,lastRaw=null,failed=false;
let freshEditor=false,edit=null,historyStack=[],forward=[],lastField='',lastEdit=0,menuNote='',tagToEdit=null,confirmFn,undoToast,toastTimer;
const get=id=>db.notes.find(n=>n.id===id),tag=id=>db.tags.find(t=>t.id===id);
const titleOf=n=>n.title.trim()||n.body.trim().split('\n')[0].slice(0,120)||n.tasks.find(t=>t.text.trim())?.text||'بدون عنوان';
const plain=n=>[n.title,n.body,...n.tasks.filter(t=>t.text.trim()).map(t=>(t.done?'☑ ':'☐ ')+t.text)].filter(Boolean).join('\n');
const meaningful=n=>!!(n.files?.length||n.title.trim()||n.body.trim()||n.tasks.some(t=>t.text.trim()));
function fresh(){return {id:uid(),title:'',body:'',tasks:[],list:false,pin:false,fav:false,status:'active',color:'blank',art:'none',tag:'',goal:'',created:Date.now(),updated:Date.now()}}
function initial(examples=false){
 const tags=['شخصي','دراسة','أفكار','سفر'].map((name,i)=>({name,id:uid(),c:i}));
 function sample(title,body,tasks,color,art,tagIndex,minutes,pin){
  const at=Date.now()-minutes*60000;
  return {...fresh(),sample:true,title,body,tasks:tasks.map(text=>({text:text.replace(/^\*/,''),
   done:text.startsWith('*')})),list:!!tasks.length,color,art,tag:tags[tagIndex].id,pin,created:at,updated:at};
 }
 return {version:1,tags,notes:!examples?[]:[
  sample('مهام النهارده','',['*مراجعة المحاضرة','تسليم الواجب','ترتيب المكتب'],'lilac','planner',1,5,true),
  sample('أفكار للمشروع','متجر إلكتروني للمنتجات اليدوية، كل قطعة ليها حكاية يكتبها صاحبها بنفسه.',[],'yellow','bulb',2,38,true),
  sample('قائمة القراءة','• العادات الذرية\n• نظرية الفستق\n• فن اللامبالاة',[],'mint','books',0,135,true),
  sample('قائمة المشتريات','',['*لبن وبيض','عيش توست','قهوة'],'peach','bag',0,188,false),
  sample('رحلة إسكندرية','نفطر على البحر، ونزور مكتبة الإسكندرية ونتمشى على الكورنيش وقت الغروب.',[],'sky','plane',3,1470,false),
  sample('رسالة لنفسي','مش لازم تخلّص كل حاجة النهارده. خطوة صغيرة كل يوم كفاية.',[],'pink','mug',0,2940,false)
 ]};
}
function warn(message){$('#notice').textContent=message;$('#notice').hidden=!message}
function save(){
 try{
  const raw=JSON.stringify(db);
  localStorage.setItem(key,raw);lastRaw=raw;failed=false;warn('');
 }catch{
  if(!failed)toast('الحفظ على الجهاز متعذّر. صدّر نسخة من الإعدادات قبل الإغلاق.');
  failed=true;warn('آخر تغييراتك لسه ما اتحفظتش على الجهاز. صدّر نسخة من الإعدادات قبل ما تقفل الصفحة.');
 }
}
function load(){
 try{
  const p=JSON.parse(localStorage.getItem(prefsKey));
  if(p)prefs={paper:p.paper!==false,dark:p.themeChoice?p.dark!==false:true,themeChoice:!!p.themeChoice,view:['grid','list','kanban','table'].includes(p.view)?p.view:'grid',sort:Object.hasOwn(sorts,p.sort)?p.sort:'recent',size:[1,1.14,1.28].includes(p.size)?p.size:1};
  lastRaw=localStorage.getItem(key);
  db=lastRaw?JSON.parse(lastRaw):initial();if(addNewTags(db)||!lastRaw)save();
 }catch{db=initial();addNewTags(db);failed=true;warn('مش قادر أقرأ التخزين المحلي. خُد نسخة احتياطية قبل إغلاق الصفحة.')}
}
function applyPrefs(remember=true){
 document.documentElement.classList.toggle('dark',prefs.dark);
 document.body.classList.toggle('plainPaper',prefs.paper===false);
 document.documentElement.style.setProperty('--size',prefs.size+'rem');
 $('.themeSwitch').setAttribute('aria-checked',String(prefs.dark));
 $('meta[name=theme-color]').content=prefs.dark?'#06090a':'#f9f9fc';
 for(const v of ['grid','list','kanban','table'])$('[data-action='+v+']').setAttribute('aria-pressed',String(prefs.view===v));
 if(remember)try{localStorage.setItem(prefsKey,JSON.stringify(prefs))}catch{}
}
function when(ts){
 let elapsed=Math.max(0,Math.floor((Date.now()-ts)/60000));
 if(elapsed<1)return 'الآن';
 if(elapsed===1)return 'منذ دقيقة';
 if(elapsed===2)return 'منذ دقيقتين';
 if(elapsed<60)return 'منذ '+arNum(elapsed)+(elapsed<=10?' دقائق':' دقيقة');
 const h=Math.floor(elapsed/60);
 if(h<2)return 'منذ ساعة';
 if(h===2)return 'منذ ساعتين';
 if(h<24)return 'منذ '+arNum(h)+(h<=10?' ساعات':' ساعة');
 let date=new Date(ts),today=new Date(),yesterday=new Date(today);
 yesterday.setDate(today.getDate()-1);
 return date.toDateString()===yesterday.toDateString()?'أمس':date.toLocaleDateString('ar-EG',{day:'numeric',month:'long',...(today.getFullYear()!==date.getFullYear()?{year:'numeric'}:{})});
}
function button(action,i,label,extra='',cls='',filled=false){
 return `<button type="button" class="icon ${cls}" data-action="${action}" title="${esc(label)}" aria-label="${esc(label)}" ${extra}>${icon(i,filled)}</button>`;
}
function dot(c){return '<span class="dot" style="--dot:'+dots[c]+'"></span>'}
function nav(){
 const active=db.notes.filter(n=>n.status==='active');
 const total={all:active.length,favorite:active.filter(n=>n.fav).length,archive:db.notes.filter(n=>n.status==='archive').length,trash:db.notes.filter(n=>n.status==='trash').length};
 if(!Object.hasOwn(layouts,page)&&!tag(page)&&!isStage(page))page='all';
 $('#pageName').textContent=isStage(page)?'أهدافي':layouts[page]||tag(page)?.name;
 const newTitle=isStage(page)?'هدف جديد':'ملاحظة جديدة';
 $('#newLabel').textContent=newTitle;$('.new').title=newTitle;$('.fab').setAttribute('aria-label',newTitle);
 query.placeholder=innerWidth<=405?'بحث ذكي…':isStage(page)?'ابحث في المرحلة دي...':'بحث ذكي في ملاحظاتك…';
 $('#quick').hidden=page!=='all'||!!query.value;
 query.setAttribute('aria-label',isStage(page)?'ابحث في المرحلة دي':'ابحث في الملاحظات');
 $('#homeBanner').hidden=$('#quick').hidden;
 $('#nav').innerHTML=Object.keys(layouts).map((id,i)=>`<button class="nav" data-action="page" data-val="${id}" ${id===page?'aria-current="page"':''}>${icon(['note','heart','archive','trash'][i])}${i===0?'كل الملاحظات':layouts[id]}${total[id]?'<span class="count">'+total[id]+'</span>':''}</button>`).join('');
 $('#nav').children[0].insertAdjacentHTML('afterend',goalNav(active));
 $('#tags').innerHTML=tagsShown().map(t=>`<div class="tagWrap"><button class="nav" data-action="page" data-val="${t.id}" ${page===t.id?'aria-current="page"':''}>${dot(t.c)}<span class="cut">${esc(t.name)}</span></button>${button('editTag','more','تعديل تصنيف '+t.name,'data-val="'+t.id+'"')}</div>`).join('');
}
function check(done){return '<span class="tick">'+icon('check')+'</span>'}
function card(n){
 const goal=isStage(n.goal),category=tag(n.tag),title=titleOf(n),trash=n.status==='trash';
 let body=n.title.trim()?n.body:n.body.trim().split('\n').slice(1).join('\n');
 let lines=n.tasks.map((t,i)=>({...t,i})).filter(t=>t.text.trim()).sort((a,b)=>Number(a.done)-Number(b.done)).slice(0,body.trim()?1:3);
 const preview=lines.map(t=>`<button class="tline ${t.done?'done':''}" data-action="tick" data-val="${t.i}" role="checkbox" aria-checked="${t.done}" ${trash?'disabled':''}>${check(t.done)}<span dir="auto" class="taskText cut">${esc(t.text)}</span></button>`).join('');
 return `<article class="card ${n.color}" data-id="${n.id}" style="--tint:var(--${n.color})">
 <div class="cardHead">
 <h3><button class="cardTitle cut" data-action="open" dir="auto">${esc(title)}</button></h3>
 ${!trash&&n.fav?button('favorite','heart','إزالة من المفضلة','','liked',true):''}
 ${n.status==='active'&&n.pin?button('pin','pin','إلغاء التثبيت','','pinned',true):''}
 ${trash?button('restore','restore','استرجاع'):''}
 ${button('more','more','خيارات '+title,'','more')}
 </div>
 <div class="preview">${query.value.trim()&&engine.score(n,query.value)<200?'<small class="d-near">كلمات قريبة</small>':''}${n.files?.length?'<small class="d-near">مرفقات · '+arNum(n.files.length)+'</small>':''}${body.trim()?'<p dir="auto" class="excerpt" '+(lines.length?'style="-webkit-line-clamp:2"':'')+'>'+esc(body)+'</p>':''}${preview}</div>
 <div class="cardBase"><div class="cardFoot">${goal?stageBadge(n):""}${category?'<span class="pill">'+dot(category.c)+'<span class="cut">'+esc(category.name)+'</span></span>':''}
 <time data-ts="${n.updated}" title="${new Date(n.updated).toLocaleString('ar-EG')}">${when(n.updated)}</time></div>
 ${doodle(n.art)}</div>${collections.cardDetail(n)}</article>`;
}
function render(){
 nav();window.refreshTaskAlerts?.();
 const q=normalized(query.value.trim()).split(/\s+/).filter(Boolean);
 $('[data-action=clear]').hidden=!query.value;$('#voiceHome').hidden=!!query.value;
 renderGoalSpace(q.length>0);collections.render(q.length>0);board.dataset.space=page;
 const scores=new Map(),f=$('#filters'),kind=$('#searchKind'),period=$('#searchTime'),st=$('#searchTag'),oldTag=st.value;
 f.hidden=!q.length;
 st.innerHTML='<option value="">كل التصنيفات</option>'+db.tags.map(t=>'<option value="'+esc(t.id)+'">'+esc(t.name)+'</option>').join('');
 st.value=tag(oldTag)?oldTag:'';
 if(!q.length){st.value=kind.value=period.value=''}
 let notes=db.notes.filter(n=>{
  if(page==='archive'||page==='trash'){if(n.status!==page)return false}
  else if(n.status!=='active'||(isStage(page)&&n.goal!==page)||(page==='favorite'&&!n.fav)||(tag(page)&&page!==n.tag))return false;
  if(!q.length)return true;
  if((st.value&&st.value!==n.tag)||(kind.value==='favorite'&&!n.fav)||(kind.value==='goals'&&!n.goal)||(kind.value==='open'&&!n.tasks.some(t=>!t.done&&t.text.trim())))return false;
  if(period.value&&dayKey(n.updated)<dayKey(Date.now()-(+period.value-1)*86400000))return false;
  const value=engine.score(n,query.value);scores.set(n.id,value);return value>0;
 });
 notes.sort((a,b)=>({recent:()=>b.updated-a.updated,old:()=>a.created-b.created,created:()=>b.created-a.created,name:()=>titleOf(a).localeCompare(titleOf(b),'ar')})[prefs.sort]());
 if(q.length)notes.sort((a,b)=>scores.get(b.id)-scores.get(a.id));
 if(!notes.length){
  if(isStage(page)&&!q.length){board.innerHTML='';return}
  if(page==='all'&&!q.length&&!db.notes.length){
   board.innerHTML=`<section class="d-start"><h2>إيه اللي في بالك؟</h2>
    <p>اكتب أول فكرة أو اعمل قائمة لمهامك.<br>نوتة هتحفظها على جهازك تلقائيًا.</p>
    <button class="primary" data-action="new">${icon('plus')} اكتب أول ملاحظة</button>
    <button class="secondary" data-action="desk" data-val="templates">${icon("templates")} ابدأ من قالب</button>
    <button class="a-link" data-action="examples">جرّب ٦ ملاحظات جاهزة</button></section>`;return
  }
  const [title,hint]=q.length?['مفيش نتائج','جرّب كلمة تانية أو امسح البحث.']:({
   favorite:['المفضلة فاضية','من خيارات أي ملاحظة، اختار «إضافة للمفضلة».'],
   trash:['السلة فاضية','الملاحظات اللي هتحذفها هتلاقيها هنا.'],
   archive:['الأرشيف فاضي','استخدم الأرشيف عشان تخبّي الملاحظات اللي خلّصتها.']
  })[page]||['ابدأ أول ملاحظة','اكتب فكرة أو اعمل قائمة مهام.'];
  board.innerHTML=`<div class="empty"><div class="pic">${icon(q.length?'search':page==='archive'?'archive':page==='favorite'?'heart':'note',false,42)}</div><h2>${title}</h2><p>${hint}</p>${q.length?'<button class="secondary" data-action="clear">مسح البحث</button>':!['trash','archive','favorite'].includes(page)?'<button class="primary" data-action="new">ملاحظة جديدة</button>':''}</div>`;return;
 }
 if(['kanban','table'].includes(prefs.view)&&page!=='trash'&&page!=='archive'){
  workspace.show(notes);return
 }
 const group=(title,i,arr)=>arr.length?`<section><div class="sectionHeading">${icon(i,false,20)}<h2>${title}</h2><span class="rule"></span>${page==='trash'&&!q.length?'<button class="danger" data-action="emptyTrash">تفريغ السلة</button>':''}</div><div class="cards ${prefs.view==='list'?'rows':''}">${arr.map(card).join('')}</div></section>`:'';
 if(page==='archive'&&!q.length&&prefs.sort==='recent'){board.innerHTML=collections.monthGroups(notes).map(g=>group(g.label,'archive',g.notes)).join('');return}
 if(q.length||page==='archive'||page==='trash'){
  board.innerHTML=group(q.length?'نتائج البحث ('+arNum(notes.length)+')':layouts[page],q.length?'search':page,notes);return;
 }
 const pins=notes.filter(n=>n.pin);
 board.innerHTML=group('المثبّتة','pin',pins)+group(pins.length?'ملاحظات أخرى':(isStage(page)?(page==='consider'?'أفكاري':page==='plan'?'أهداف وخطوات':'إنجازاتي'):page==='favorite'?'ملاحظاتي المفضلة':prefs.sort==='recent'?'آخر الملاحظات':'الملاحظات'),'note',notes.filter(n=>!n.pin));
}
function drawer(show=false){
 $('#veil').hidden=!show;document.body.classList.toggle('drawer',show);
 $('main').inert=show;$('.fab').inert=show;
 if(show){closePopup();document.activeElement?.blur();$('.close-side').focus({preventScroll:true})}
}
function navigate(id){if(isStage(id))lastStage=id;page=id;query.value='';drawer();render();if(!matchMedia('(prefers-reduced-motion: reduce)').matches){board.animate?.([{opacity:.4,transform:'translateY(7px)'},{opacity:1,transform:'translateY(0)'}],{duration:210,easing:'ease-out'})}window.scrollTo(0,0)}
function applyNote(n,action){
 if(!n)return;
 if(action==='remove')return ask('حذف نهائي','الملاحظة هتتمسح من الجهاز ومش هتقدر تسترجعها.','حذف نهائي',()=>{dropNotes([n]);removeFiles(n);db.notes=db.notes.filter(x=>x.id!==n.id);save();render();toast('تم الحذف النهائي')});
 if(action==='duplicate'){
  let copy={...clone(n),asTemplate:false,refs:[],phase:'',files:[],tasks:n.tasks.map(t=>({...taskKit.fields({...t,log:null}),id:uid(),text:t.text,done:t.done})),achievedAt:0,id:uid(),title:'نسخة من '+titleOf(n),sample:false,created:Date.now(),updated:Date.now(),pin:false,status:'active'};
  db.notes.unshift(copy);save();navigate('all');return openEditor(copy.id)
 }
 const before={status:n.status,pin:n.pin,fav:n.fav,previous:n.previous,sample:n.sample};
 let message='';
 if(action==='favorite')n.fav=!n.fav;
 if(action==='pin')n.pin=!n.pin;
 if(action==='archive'){n.status=n.status==='archive'?'active':'archive';message=n.status==='active'?'رجعت الملاحظة لملاحظاتك':'اتنقلت للأرشيف'}
 if(action==='trash'){n.previous=n.status;n.status='trash';message='اتنقلت لسلة المهملات'}
 if(action==='restore'){if(db.excluded?.includes(n.id))n.id=uid();n.status=n.previous==='archive'?'archive':'active';message=n.status==='archive'?'رجعت للأرشيف':'رجعت الملاحظة لملاحظاتك'}
 if(['pin','favorite','archive'].includes(action))n.sample=false;
 save();render();
 if(message||action==='favorite'&&page==='favorite')toast(message||'اتشالت من المفضلة',()=>{let curr=get(n.id);if(curr){Object.assign(curr,before);save();render()}});
}


function layer(el){
 if(el.hidePopover&&el.matches(':popover-open'))el.hidePopover();
 (panel.open?panel:editor.open?editor:document.body).append(el);el.hidden=false;
 if(el.showPopover)el.showPopover();
}
function hide(el){
 if(el.hidePopover&&el.matches(':popover-open'))el.hidePopover();
 el.hidden=true;document.body.append(el);
}
function toast(text,undo){
 clearTimeout(toastTimer);undoToast=undo;
 snack.innerHTML='<span>'+esc(text)+'</span>'+(undo?'<button data-action="undoToast">تراجع</button>':'');
 layer(snack);toastTimer=setTimeout(()=>hide(snack),undo?5500:3300)
}
function closePopup(){if(!popup.hidden)hide(popup)}
function menu(anchor,html,wide=false){
 popup.innerHTML=html;popup.className=wide?'wide':'';layer(popup);
 const r=anchor.getBoundingClientRect(),w=popup.offsetWidth,h=popup.offsetHeight;
 const bound=(v,max)=>Math.max(10,Math.min(v,max-10));
 popup.style.left=bound(r.left+r.width/2-w/2,innerWidth-w)+'px';
 popup.style.top=bound(r.bottom+h+12<innerHeight?r.bottom+5:r.top-h-5,innerHeight-h)+'px';
 if(anchor.matches(':focus-visible'))popup.querySelector('button')?.focus({preventScroll:true});
}
function row(a,i,label,val='',selected=false,cls=''){
 return `<button class="nav ${cls}" data-action="${a}" data-val="${esc(val)}" ${selected?'aria-pressed="true"':''}>${i?icon(i):''}<span class="cut">${esc(label)}</span>${selected?'<span class="trailing">'+icon('check',false,16)+'</span>':''}</button>`
}
function more(anchor,n,inEditor=false){
 menuNote=n.id;
 let html='';
 if(n.status==='trash')html=row('restore','restore','استرجاع')+row('remove','trash','حذف نهائي','',false,'danger');
 else{
  if(inEditor)html+=row('quiet','leaf','وضع الهدوء');
  if(n.status==='active'&&meaningful(n))html+=row('desk','relation','روابط الملاحظة','references')+row('desk','templates',n.asTemplate?'إزالة من القوالب':'استخدام كقالب','templateFlag');
  html+=row('desk','rewind','آلة الزمن','history')+row('desk','memory','الذاكرة الذكية','memory');
  if(n.status==='active'&&meaningful(n))html+=row('desk','lock','نقل للخزنة','vault')+row('desk','note','ملفات الملاحظات','files');
  if(!inEditor){
   html+=row('open','pen','تعديل');
   if(n.status==='active')html+=row('pin','pin',n.pin?'إلغاء التثبيت':'تثبيت');
   html+=row('favorite','heart',n.fav?'إزالة من المفضلة':'إضافة للمفضلة');
  }
  if(n.status==='active'){
   html+=row('stageMenu','target',isStage(n.goal)?'تغيير مرحلة الهدف':'تحويل لهدف');
   html+=row('schedule','calendar','موعد وتذكير');
  }
  html+=row('duplicate','copy','عمل نسخة')+row('copy','note','نسخ النص');
  if(navigator.share)html+=row('share','share','مشاركة');
  html+=row('txt','download','تنزيل كملف نصي')+'<hr>'+row('archive','archive',n.status==='archive'?'إرجاع من الأرشيف':'نقل للأرشيف')+row('trash','trash','نقل للسلة','',false,'danger')
 }
 menu(anchor,html)
}
function displayPanel(title,html){
 closePopup();hide(snack);
 panel.innerHTML='<div class="panelTitle"><h2 id="panelTitle">'+esc(title)+'</h2>'+button('closePanel','x','إغلاق')+'</div>'+html;
 if(!panel.open)panel.showModal();
}
function closePanel(){closePopup();hide(snack);panel.close();confirmFn=null}
function ask(title,text,yes,fn,destructive=true){
 confirmFn=fn;
 displayPanel(title,`<p>${esc(text)}</p><div class="actions"><button class="secondary" data-action="closePanel">إلغاء</button><button class="${destructive?'dangerButton':'primary'}" data-action="confirm">${esc(yes)}</button></div>`);
}
function editTag(id){
 const t=tag(id);
 tagToEdit=t?{...t}:{id:uid(),name:'',c:db.tags.length%dots.length};
 displayPanel(t?'تعديل التصنيف':'تصنيف جديد',`<form id="tagForm">
 <input class="field" autocomplete="off" id="tagName" placeholder="اسم التصنيف" aria-label="اسم التصنيف" value="${esc(t?.name)}" required maxlength="28">
 <div class="swatches">${dots.map((c,i)=>`<button class="swatch" style="--color:${c}" type="button" data-action="chooseDot" data-val="${i}" aria-pressed="${tagToEdit.c===i}" aria-label="${['بنفسجي','أزرق','أصفر','أخضر','وردي','برتقالي','رمادي'][i]}"></button>`).join('')}</div>
 <div class="actions">${t?'<button type="button" class="danger" data-action="removeTag">حذف التصنيف</button><span class="spacer"></span>':''}<button type="button" class="secondary" data-action="closePanel">إلغاء</button><button class="primary">حفظ</button></div></form>`);
 $('#tagName').focus()
}
panel.addEventListener('submit',e=>{
 e.preventDefault();const name=$('#tagName').value.trim();
 if(!name||db.tags.some(t=>t.id!==tagToEdit.id&&normalized(t.name)===normalized(name)))return toast(!name?'اكتب اسم التصنيف':'الاسم ده موجود بالفعل');
 tagToEdit.name=name;
 if(tag(tagToEdit.id))Object.assign(tag(tagToEdit.id),tagToEdit);else db.tags.push(tagToEdit);
 closePanel();save();render();
 if(editor.open){edit.tag=tagToEdit.id;commit();editorStyle()}
});
function settings(){
 displayPanel('الإعدادات',`
 <div class="hrow">حجم الخط<div class="view">${[1,1.14,1.28].map((v,i)=>`<button class="icon" data-action="size" data-val="${v}" aria-label="${['عادي','كبير','كبير جدًا'][i]}" aria-pressed="${prefs.size===v}" style="font-size:${v}rem;font-weight:650">أ</button>`).join('')}</div></div>
 <button class="nav paperPref" role="switch" data-action="paper" aria-checked="${prefs.paper!==false}">رسومات الخلفية<span class="switch"></span></button>
 <hr><h3>بياناتك</h3><p class="small">الملاحظات محفوظة في المتصفح ده على جهازك. قبل تغيير الجهاز أو مسح بيانات المتصفح، نزّل نسخة احتياطية. النسخة بتشمل الأرشيف والسلة، من غير المرفقات والخزنة وإصدارات آلة الزمن. الملف غير مشفّر.</p>
 ${row('backup','download','تصدير نسخة احتياطية')+row('import','upload','استيراد نسخة احتياطية')}
 ${db.notes.some(n=>n.sample&&n.status!=="trash")?row('clearExamples','trash','نقل الأمثلة للسلة','',false,'danger'):''}
 <hr>${row('install','plus','إضافة للشاشة الرئيسية')}
 ${row('desk','lock','الخصوصية والصلاحيات','privacy')}${row('lab','plug','خيارات المطورين')}
 <p class="small">NOTA AI · إصدار ١٦ · مجانية من غير إعلانات</p><div class="a-backbar"><button class="secondary" data-action="closePanel">رجوع</button></div>`);
}
function download(name,data,mime){
 const url=URL.createObjectURL(new Blob([data],{type:mime}));
 const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function backupData(){return {app:'NOTA',version:db.version,tags:db.tags,notes:db.notes.map(({files,links,...n})=>n)}}
function exportBackup(){
 const day=new Date().toISOString().slice(0,10);
 download('NOTA-'+day+'.json',JSON.stringify(backupData(),null,2),'application/json')
}
function merged(data){
 if(data?.app!=='NOTA'||data.version!==1||!Array.isArray(data.notes)||!Array.isArray(data.tags))throw Error();
 const next=clone(db),ids=new Map();
 for(const t of data.tags){
  if(typeof t.id!=='string'||typeof t.name!=='string'||!t.name.trim()||t.name.length>28||!Number.isInteger(t.c)||!dots[t.c]||ids.has(t.id))throw Error();
  let match=next.tags.find(a=>normalized(a.name)===normalized(t.name));
  if(!match){match={name:t.name,c:t.c,id:uid()};next.tags.push(match)}
  ids.set(t.id,match.id)
 }
 function fingerprint(n){return JSON.stringify([n.title,n.body,n.tasks.map(t=>[t.text,t.done,taskKit.fields(t)]),n.color,n.art,n.tag,n.goal||'',n.list,n.pin,n.fav,n.status,n.sample?'example':n.created,n.sample?'example':n.updated,n.due||'',n.planDay||'',!!n.noMemory,n.phase||'',!!n.asTemplate])}
 const copies=new Map(),mapping=new Map(),pendingRefs=[];
 for(const n of db.notes)copies.set(fingerprint(n),n);
 for(const n of data.notes){
  if(typeof n.title!=='string'||typeof n.body!=='string'||!Array.isArray(n.tasks)||!Object.hasOwn(colors,n.color)||!Object.hasOwn(pics,n.art)||typeof n.color!=='string'||typeof n.art!=='string'||!['archive','trash','active'].includes(n.status)||![n.created,n.updated].every(v=>Number.isSafeInteger(v)&&v>=0&&v<8640000000000000))throw Error();
  const tasks=n.tasks.map(t=>{if(typeof t.text!=='string')throw Error();return {...taskKit.fields(t),text:t.text,done:!!t.done,id:typeof t.id==='string'&&/^[a-z0-9]{1,64}$/.test(t.id)?t.id:uid(),doneAt:Number.isSafeInteger(t.doneAt)?t.doneAt:0}});
  const clean={id:uid(),...workspace.fields(n),achievedAt:Number.isSafeInteger(n.achievedAt)?n.achievedAt:0,planDay:typeof n.planDay==='string'?n.planDay:'',due:typeof n.due==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(n.due)?n.due:'',noMemory:!!n.noMemory,title:n.title,body:n.body,color:n.color,art:n.art,goal:isStage(n.goal)?n.goal:'',tag:ids.get(n.tag)||'',created:n.created,updated:n.updated,pin:!!n.pin,fav:!!n.fav,list:!!n.list||tasks.length>0,tasks,status:n.status,previous:n.previous==='archive'?'archive':'active',sample:!!n.sample};
  const sig=fingerprint(clean),found=copies.get(sig);
  if(n.id)mapping.set(n.id,found?.id||clean.id);
  if(found)continue;
  next.notes.push(clean);copies.set(sig,clean);pendingRefs.push(clean)
 }
 for(const n of pendingRefs){
  if(n.parentId)n.parentId=mapping.get(n.parentId)||'';
  if(n.parentId===n.id)n.parentId='';
  n.refs=n.refs.map(id=>mapping.get(id)).filter(id=>id&&id!==n.id)
 }
 return next;
}
$('#importFile').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 if(file.size>24*1024*1024)return toast('ملف النسخة كبير جدًا.');
 try{
  reviewImport(JSON.parse(await file.text()))
 }catch{toast('الملف ده مش نسخة احتياطية صالحة من NOTA')}
};
function reviewImport(data){
  const next=merged(data);
  const count=next.notes.length-db.notes.length,newtags=next.tags.length-db.tags.length;
  if(!count&&!newtags)return toast('كل الملاحظات والتصنيفات دي موجودة بالفعل');
  ask('استيراد النسخة','هنضيف '+arNum(count)+' من الملاحظات و'+arNum(newtags)+' من التصنيفات من غير ما نمسح أي حاجة عندك.','استيراد',()=>{
   const before=db;db=merged(data);save();
   if(failed){db=before;save();toast('مساحة التخزين مش كفاية للاستيراد. بياناتك الحالية زي ما هي.');return}
   navigate('all');toast('تم استيراد النسخة')
  },false)
}
async function sendText(n,kind){
 const text=plain(n);
 if(!text)return toast('اكتب ملاحظة الأول');
 if(kind==='txt')return download(titleOf(n).replace(/[\\/:*?"<>|]/g,' ').slice(0,70)+'.txt','\uFEFF'+text,'text/plain;charset=utf-8');
 try{
  if(kind==='share'&&navigator.share)await navigator.share({title:titleOf(n),text});
  else{await navigator.clipboard.writeText(text);toast('تم نسخ النص')}
 }catch(e){
  if(e.name!=='AbortError'){displayPanel('انسخ النص يدويًا','<textarea class="field" rows="6" readonly dir="auto">'+esc(text)+'</textarea>');$('#panel textarea').select()}
 }
}


function openEditor(id){
 timeline.start();
 const n=get(id);
 drawer();closePopup();hide(snack);
 freshEditor=!n;edit=n?clone(n):{...fresh(),phase:prefs.view==='kanban'&&innerWidth<=790?workspace.lane:'',...goalDefaults(page),tag:tag(page)?.id||'',fav:page==='favorite'};
 historyStack=[];forward=[];lastField='';menuNote=edit.id;
 editor.className='';editor.innerHTML=`<div class="bar">
  <button class="primary" data-action="finish">تم</button>
  <button class="ghost" id="leaveQuiet" data-action="quiet" hidden>خروج من الهدوء</button>
  <button class="ghost" id="quietClock" data-action="clock" hidden>${icon('clock')} مؤقّت</button>
  <button class="ghost" id="quietStyle" data-action="quietStyle" aria-label="تنسيق وضع الهدوء" hidden>أ<span>أ</span></button>
  <span class="spacer"></span>
  ${button('undo','undo','تراجع')+button('redo','redo','إعادة')+button('expand','expand','ملء الشاشة')+button('pin','pin','تثبيت')+button('favorite','heart','إضافة للمفضلة')+button('more','more','خيارات الملاحظة')}
 </div>
 <div id="writing"><div><div id="pageTrail"></div>
 <div class="pageBar"><button data-action="desk" data-val="commands"><b>/</b> أوامر</button><button data-action="desk" data-val="outline">${icon('list',false,16)}الفهرس</button><button data-action="desk" data-val="tree">${icon('relation',false,16)}صفحات فرعية</button></div>
 <div id="goalEdit" hidden></div>
 <textarea rows="1" dir="auto" placeholder="العنوان" aria-label="العنوان" id="title"></textarea>
 <textarea rows="1" dir="auto" placeholder="اكتب اللي في بالك..." aria-label="نص الملاحظة" id="body"></textarea>
 <div id="taskList"></div>
 <div id="subPages"></div><div id="noteRelations"></div><div class="d-inline">${edit.art==='bag'||/تسوق|مشتريات/.test(edit.title)?'<button data-action="desk" data-val="shop">المشتريات</button>':''}<button data-action="desk" data-val="draw">${icon('pen',false,17)}ارسم</button><button data-action="desk" data-val="voice">${icon('mic',false,17)}كلّم نوتة</button><button data-action="desk" data-val="local">${icon('spark',false,17)}تحليل محلي</button><button data-action="desk" data-val="memory">${icon('memory',false,17)}الذاكرة الذكية</button><button data-action="desk" data-val="media">${icon('clip',false,17)}<span id="fileCount">مرفقات</span></button><button data-action="desk" data-val="references" id="linkNotes">${icon('relation',false,17)}ربط ملاحظة</button></div>
 </div></div>
 <div class="bar bottom">
  ${button('palette','palette','اللون والرسمة')+button('tasks','tasks','قائمة مهام')}
  <button class="ghost" data-action="chooseTag"></button>
  <button class="text-tools" data-action="textTools" title="أدوات النص" aria-label="أدوات النص">${icon('spark',false,19)}<span>أدوات النص</span></button><span class="meta" id="saved" role="status"></span>
 </div>`;
 editor.showModal();restoreFields();
 if(edit.status==='trash'){
  $$('#writing textarea').forEach(el=>el.readOnly=true);$$('#writing button').forEach(el=>el.disabled=true);
  $$('#editor .bar [data-action]').forEach(el=>{if(!['finish','more','expand'].includes(el.dataset.action))el.hidden=true});
  $('#saved').innerHTML='<button class="secondary" data-action="restore">استرجاع الملاحظة</button>';
 }else if(!n)$('#title').focus();
 else if(matchMedia('(pointer:fine)').matches)$('#body').focus({preventScroll:true})
}
function restoreFields(){
 $('#title').value=edit.title;$('#body').value=edit.body;renderTasks();editorStyle();
}
function auto(el){if(!el)return;el.style.height='auto';el.style.height=el.scrollHeight+'px'}
function resizeEditor(){$$('#writing textarea').forEach(auto)}
function renderTasks(focusIndex=-1,caret=null){
 $('#body').classList.toggle('mixed',edit.list);
 $('#body').placeholder=edit.list?'وصف اختياري...':'اكتب اللي في بالك...';
 $('#taskList').innerHTML=!edit.list?'':edit.tasks.map((t,i)=>`<div class="editTask ${t.done?'done':''}"><button data-action="editTick" data-val="${i}" role="checkbox" aria-label="مهمة ${i+1}" aria-checked="${t.done}">${check(t.done)}</button><textarea dir="auto" rows="1" placeholder="مهمة جديدة" aria-label="نص المهمة ${i+1}" class="taskText" data-item="${i}"></textarea>${button('taskDetail','calendar','تفاصيل المهمة '+(i+1),'data-val="'+i+'"','qEdit')}${edit.tasks.length>1?button('moveTask','down','ترتيب المهمة '+(i+1),'data-val="'+i+'"','order-task'):''}${button('deleteTask','x','حذف المهمة','data-val="'+i+'"')}</div>${taskKit.info(t)?`<button class="qMeta" data-action="taskDetail" data-val="${i}">${esc(taskKit.info(t))}</button>`:''}`).join('')+'<button class="addTask" data-action="addTask">'+icon('plus')+'إضافة مهمة</button>';
 const complete=edit.tasks.filter(t=>t.done).length;
 if(complete&&edit.list)$('#taskList').insertAdjacentHTML('beforeend',`<div class="qRow qOptions"><button class="a-link" data-action="hideFinished">${$('#taskList').classList.contains('foldDone')?'إظهار المنجزة':'إخفاء المنجزة'} (${arNum(complete)})</button><button class="a-link" data-action="resetChecks">إعادة استخدام القائمة</button></div>`);
 $$('#taskList textarea').forEach((el,i)=>el.value=edit.tasks[i].text);resizeEditor();
 if(focusIndex>=0){
  const f=$('[data-item="'+focusIndex+'"]');
  if(f){f.focus();f.setSelectionRange(caret??f.value.length,caret??f.value.length)}
 }
}
function editorStyle(){
 renderGoalEdit();
 editor.style.setProperty('--tint','var(--'+edit.color+')');
 const t=tag(edit.tag),pin=$('#editor [data-action=pin]'),fav=$('#editor [data-action=favorite]');
 pin.hidden=edit.status!=='active';
 for(const [el,i,flag,on,off] of [[pin,'pin',edit.pin,'إلغاء التثبيت','تثبيت'],[fav,'heart',edit.fav,'إزالة من المفضلة','إضافة للمفضلة']]){
  el.setAttribute('aria-pressed',flag);el.title=flag?on:off;el.setAttribute('aria-label',el.title);el.innerHTML=icon(i,flag)
 }
 fav.classList.toggle('liked',edit.fav);
 $('#editor [data-action=tasks]').setAttribute('aria-pressed',edit.list);
 $('#editor [data-action=chooseTag]').innerHTML=(t?dot(t.c):icon('tag'))+'<span class="cut">'+esc(t?.name||'تصنيف')+'</span>';
 updateSaveStatus()
}
function updateSaveStatus(){
 workspace.relations(edit);pages.context(edit);if(edit?.goal)renderGoalEdit();$('#fileCount').textContent='مرفقات'+(edit.files?.length?' · '+arNum(edit.files.length):'');
 $('#editor [data-action=undo]').disabled=!historyStack.length;
 $('#editor [data-action=redo]').disabled=!forward.length;
 const count=plain(edit).replace(/[☑☐]/g,'').trim().split(/\s+/).filter(Boolean).length;
 $('#saved').innerHTML=(failed?'تعذّر الحفظ':!meaningful(edit)?'حفظ تلقائي':'تم الحفظ')+(count?'<span class="words">'+arNum(count)+(count>=3&&count<=10?' كلمات':' كلمة')+'</span>':'')
}
function snapshot(field=''){
 const now=Date.now();
 if(!field||lastField!==field||now-lastEdit>750){
  historyStack.push(clone(edit));if(historyStack.length>65)historyStack.shift()
 }
 lastField=field;lastEdit=now;forward=[]
}
function commit(){
 const i=db.notes.findIndex(n=>n.id===edit.id);
 if(meaningful(edit)){
  if(i>=0)timeline.put(db.notes[i]);
  if(edit.goal==='achieved'&&db.notes[i]?.goal!=='achieved'&&!edit.achievedAt)edit.achievedAt=Date.now();
  if(edit.goal!=='achieved')edit.achievedAt=0;
  const previousTasks=new Map(db.notes[i]?.tasks.map(t=>[t.id,t.done]));
  edit.tasks.forEach(t=>{if(!t.id)t.id=uid();if(previousTasks.has(t.id)&&previousTasks.get(t.id)!==t.done)mirrorTask(edit,t)});
  edit.updated=Date.now();edit.sample=false;
  if(i<0)db.notes.unshift(clone(edit));else db.notes[i]=clone(edit);
  save()
 }
 updateSaveStatus()
}
function finish(){
 const n=get(edit.id),has=meaningful(edit);
 if(n&&!has&&edit.status!=='trash'){
  n.previous=n.status;n.status='trash';save();
 }
 closePopup();hide(snack);editor.close();
 if(n&&has&&!n.sample&&!failed)timeline.put(n,true);
 const wasFresh=freshEditor;
 if(n&&has&&isStage(page)&&n.goal!==page){
  page=isStage(n.goal)?n.goal:'all';
  if(isStage(page))lastStage=page;query.value=''
 }
 edit=null;
 if(wasFresh&&has&&n){workspace.lane=n.phase||'';query.value='';if(page==='archive'||page==='trash'||page==='favorite'&&!n.fav||tag(page)&&n.tag!==page)page='all'}
 render();if(n&&!has)toast('الملاحظة الفاضية اتنقلت للسلة',()=>{n.status=n.previous;save();render()})
}
editor.onchange=e=>{if(e.target.id==='goalDate'){snapshot();edit.due=e.target.value;commit()}};
editor.oninput=e=>{
 if(!e.target.matches('#writing textarea'))return;
 const el=e.target;const i=el.dataset.item;
 snapshot(el.id||'item'+i);
 if(i!==undefined)edit.tasks[+i].text=el.value;else edit[el.id]=el.value;
 auto(el);commit();
};
editor.onkeydown=e=>{
 if(e.isComposing)return;
 const el=e.target,i=el.dataset.item;
 if(!el.matches('#writing textarea'))return;
 if(e.key==='Enter'&&!e.shiftKey&&!e.ctrlKey&&!e.metaKey){
  if(el.id==='title'){e.preventDefault();(edit.list&&$('[data-item="0"]')||$('#body')).focus()}
  if(i!==undefined){
   e.preventDefault();snapshot();
   const rest=el.value.slice(el.selectionEnd);
   edit.tasks[i].text=el.value.slice(0,el.selectionStart);
   edit.tasks.splice(+i+1,0,{text:rest,done:false});renderTasks(+i+1,0);commit()
  }
 }else if(i!==undefined&&e.key==='Backspace'&&el.value===''&&edit.tasks.length>1){
  e.preventDefault();snapshot();edit.tasks.splice(+i,1);renderTasks(Math.max(+i-1,0));commit()
 }
};
function picker(anchor){
 menu(anchor,`<h3>لون الملاحظة</h3><div class="swatches">${Object.keys(colors).map(c=>`<button class="swatch" data-action="color" data-val="${c}" title="${colors[c]}" aria-label="${colors[c]}" aria-pressed="${edit.color===c}" style="--color:${swatches[c]}">${edit.color===c?icon('check',false,18):''}</button>`).join('')}</div>
 <hr><h3>رسمة على الكارت</h3><div class="stickers">${Object.keys(pics).map(k=>`<button class="sticker" data-action="art" aria-pressed="${edit.art===k}" title="${pics[k]}" aria-label="${pics[k]}" data-val="${k}">${doodle(k)||icon('ban')}</button>`).join('')}</div>`,true)
}
function taskToggle(){
 if(edit.list&&edit.tasks.some(t=>Object.keys(taskKit.fields(t)).length)){
  return menu($('#editor [data-action=tasks]'),'<p>تحويل القائمة لنص هيلغي مواعيد المهام وتفاصيلها.</p>'+row('flatten','','تحويل لنص')+row('addTask','plus','إضافة مهمة'))
 }
 convertTasks()
}
function convertTasks(){
 snapshot();
 if(edit.list){
  const body=edit.tasks.filter(t=>t.text.trim()).map(t=>(t.done?'☑ ':'☐ ')+t.text).join('\n');
  edit.body=[edit.body,body].filter(Boolean).join('\n');edit.tasks=[];edit.list=false;restoreFields();$('#body').focus()
 }else{
  edit.list=true;
  edit.tasks=(edit.body.trim()?edit.body.split('\n'):['']).map(s=>({done:s.startsWith('☑ '),text:s.replace(/^(☑|☐|•|-) /,'')}));
  edit.body='';$('#body').value='';renderTasks(0);editorStyle()
 }
 commit()
}
function editorAction(a,v,el){
 switch(a){
  case 'finish':finish();break;
  case 'quiet':quietMode();break;
  case 'quietStyle':
   menu(el,row('quietTheme','moon',prefs.dark?'الوضع النهاري':'الوضع الليلي')+'<hr>'+[1,1.14,1.28].map((v,i)=>row('quietSize','',['خط عادي','خط كبير','خط كبير جدًا'][i],v,prefs.size===v)).join(''));break;
  case 'quietTheme':case 'quietSize':
   if(a==='quietTheme'){prefs.themeChoice=true;prefs.dark=!prefs.dark;}else prefs.size=+v;
   applyPrefs();resizeEditor();break;
  case 'expand':{
   const big=editor.classList.toggle('big');el.innerHTML=icon(big?'shrink':'expand');el.title=big?'تصغير':'ملء الشاشة';el.setAttribute('aria-label',el.title);resizeEditor();break
  }
  case 'more':more(el,edit,true);break;
  case 'undo':case 'redo':{
   const [from,to]=a==='undo'?[historyStack,forward]:[forward,historyStack];
   if(from.length){to.push(clone(edit));edit=from.pop();lastField='';restoreFields();commit()}
   break
  }
  case 'favorite':case 'pin':{
   const prop=a==='pin'?'pin':'fav';snapshot();edit[prop]=!edit[prop];commit();editorStyle();break
  }
  case 'palette':picker(el);break;
  case 'art':case 'color':
   snapshot();edit[a]=v;commit();editorStyle();
   if(a==='color')picker($('#editor [data-action=palette]'));
   break;
  case 'tasks':taskToggle();break;
  case 'flatten':convertTasks();break;
  case 'hideFinished':$('#taskList').classList.toggle('foldDone');renderTasks();break;
  case 'resetChecks':snapshot();edit.tasks.forEach(t=>{if(t.done)setDone(t,false);t.steps?.forEach(x=>x.done=false)});renderTasks();commit();break;
  case 'addTask':snapshot();edit.tasks.push({text:'',done:false});renderTasks(edit.tasks.length-1);commit();break;
  case 'moveTask':menu(el,(+v?row('shiftUp','','تقديم المهمة',v):'')+(+v<edit.tasks.length-1?row('shiftDown','','تأخير المهمة',v):''));break;
  case 'shiftUp':case 'shiftDown':{
   const to=+v+(a==='shiftUp'?-1:1);if(!edit.tasks[to])return;
   snapshot();edit.tasks.splice(to,0,edit.tasks.splice(+v,1)[0]);renderTasks(to);commit();break
  }
  case 'deleteTask':snapshot();edit.tasks.splice(+v,1);renderTasks();commit();break;
  case 'taskDetail':taskHub.details(edit,edit.tasks[v],{},null,true);break;
  case 'editTick':snapshot();setDone(edit.tasks[v],!edit.tasks[v].done);commit();renderTasks();break;
  case 'chooseTag':
   menu(el,row('setTag','ban','بدون تصنيف','',!edit.tag)+db.tags.map(t=>row('setTag','',t.name,t.id,edit.tag===t.id).replace('><span class="cut">','>'+dot(t.c)+'<span class="cut">')).join('')+'<hr>'+row('tagAdd','plus','تصنيف جديد'));break;
  case 'setTag':snapshot();edit.tag=v;commit();editorStyle();break;
  case 'share':case 'txt':case 'copy':sendText(edit,a);break;
  case 'archive':case 'trash':case 'remove':case 'duplicate':case 'restore':{
   if(!meaningful(edit))return toast('اكتب ملاحظة الأول');
   const id=edit.id;finish();applyNote(get(id),a);break
  }
 }
}


let installPrompt;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
async function install(){
 if(matchMedia('(display-mode:standalone)').matches)return toast('التطبيق مفتوح بالفعل من الشاشة الرئيسية');
 if(installPrompt){await installPrompt.prompt();installPrompt=null;return}
 displayPanel('إضافة NOTA للشاشة الرئيسية','<p>افتح رابط التطبيق في Chrome على التابلت، واضغط على قائمة المتصفح ⋮ واختار «إضافة إلى الشاشة الرئيسية»، وبعدها «تثبيت» أو «إنشاء اختصار» حسب المتاح.</p><p class="small">لو هتفتح التطبيق من متصفح مختلف، صدّر ملاحظاتك الأول عشان تسترجعها هناك.</p>')
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-action]'),cardEl=e.target.closest('.card'),inMenu=popup.contains(e.target);
 const a=el?.dataset.action,v=el?.dataset.val;
 const n=get(inMenu?menuNote:cardEl?.dataset.id);
 if(!popup.hidden){
  closePopup();
  if(!inMenu&&a!=='home'&&a!=='finish'&&a!=='closePanel')return
 }
 if(e.target===$('#veil'))return drawer();
 if(!el){if(cardEl)openEditor(n.id);return}
 if(a==='undoToast'){hide(snack);undoToast?.();return}
 if(a==='linkedNote'){if(get(v)?.status==='active'){finish();openEditor(v)}return}
 if(a==='desk'){if(panel.open)closePanel();return desk.show(v,editor.open?edit:n)}
 if(a==='assistant'||a==='textTools'||a==='reflect')return notaAssistant.open(a);
 if(a==='goalChat'){openEditor();return notaAssistant.open('reflect')}
 if(a==='schedule'||a==='clock')return notaServices.open(a,editor.open?edit:n);
 if(a==='stageMenu'||a==='stageSelect'||a==='stageNext'||a==='moreTags'||a==='newGoal')return goalAction(a,v,el,editor.open?edit:n);
 if(a==='tagAdd')return editTag();
 if(panel.open){
  switch(a){
   case 'closePanel':closePanel();break;
   case 'confirm':{const fn=confirmFn;closePanel();fn?.();break}
   case 'chooseDot':tagToEdit.c=+v;$$('#panel .swatch').forEach(s=>s.setAttribute('aria-pressed',String(s===el)));break;
   case 'removeTag':ask('حذف التصنيف','هنشيل التصنيف بس. كل ملاحظاتك هتفضل موجودة.','حذف',()=>{
    db.tags=db.tags.filter(t=>t.id!==tagToEdit.id);db.notes.forEach(n=>{if(n.tag===tagToEdit.id)n.tag=''});save();render()
   });break;
   case 'lab':closePanel();desk.show('lab');break;
   case 'paper':prefs.paper=prefs.paper===false;applyPrefs();el.setAttribute('aria-checked',String(prefs.paper));break;
   case 'size':prefs.size=+v;applyPrefs();settings();break;
   case 'backup':exportBackup();break;
   case 'import':$('#importFile').click();break;
   case 'install':install();break;
   case 'clearExamples':ask('نقل الأمثلة للسلة','هننقل الأمثلة اللي ما عدّلتهاش للسلة، وتقدر ترجعها منها في أي وقت.','نقل للسلة',()=>{
    const moved=db.notes.filter(n=>n.sample&&n.status!=='trash');
    moved.forEach(n=>{n.previous=n.status;n.status='trash'});save();render();
    toast('اتنقلت الأمثلة للسلة',()=>{moved.forEach(n=>{if(n.status==='trash')n.status=n.previous});save();render()})
   });break
  }
  return
 }
 if(editor.open)return editorAction(a,v,el);
 switch(a){
  case 'drawer':drawer(true);break;
  case 'drawerClose':drawer();break;
  case 'home':
   clearTimeout(searchDelay);navigate('all');$('#pageName').setAttribute('tabindex','-1');$('#pageName').focus({preventScroll:true});break;
  case 'page':navigate(v);break;
  case 'examples':{
   const demo=initial(true);
   for(const note of demo.notes){
    const label=demo.tags.find(t=>t.id===note.tag)?.name;
    note.tag=db.tags.find(t=>t.name===label)?.id||'';
    db.notes.push(note)
   }
   save();render();break
  }
  case 'new':openEditor();break;
  case 'theme':prefs.themeChoice=true;prefs.dark=!prefs.dark;applyPrefs();break;
  case 'grid':case 'list':case 'kanban':case 'table':prefs.view=a;applyPrefs();render();break;
  case 'settings':settings();break;
  case 'editTag':editTag(v);break;
  case 'sort':menu(el,'<h3>ترتيب حسب</h3>'+Object.entries(sorts).map(([k,label])=>row('sortBy','',label,k,prefs.sort===k)).join(''));break;
  case 'sortBy':workspace.clearSort();prefs.sort=v;applyPrefs();render();break;
  case 'clear':query.value='';render();query.focus();break;
  case 'more':more(el,n);break;
  case 'open':openEditor(n.id);break;
  case 'tick':timeline.put(n,true);setDone(n.tasks[v],!n.tasks[v].done);mirrorTask(n,n.tasks[v]);n.updated=Date.now();n.sample=false;save();render();break;
  case 'txt':case 'share':case 'copy':sendText(n,a);break;
  case 'emptyTrash':ask('تفريغ سلة المهملات','هنحذف كل الملاحظات اللي في السلة نهائيًا. مش هتقدر ترجعها.','تفريغ السلة',()=>{
   const removed=db.notes.filter(n=>n.status==='trash');dropNotes(removed);removed.forEach(removeFiles);db.notes=db.notes.filter(n=>n.status!=='trash');save();render();toast('تم تفريغ السلة')
  });break;
  default:if(n)applyNote(n,a)
 }
});
let searchDelay;
query.oninput=()=>{clearTimeout(searchDelay);if(db.notes.length>100&&query.value)searchDelay=setTimeout(render,100);else render()};$('#filters').onchange=render;
window.addEventListener('keydown',e=>{
 if($('#choices')?.open||$('#assist').open||$('#services').open||$('#desk').open)return;
 const mod=e.ctrlKey||e.metaKey;
 if(e.key==='Escape'){
  e.preventDefault();
  if(!popup.hidden)return closePopup();
  if(panel.open)return closePanel();
  if(editor.open&&editor.classList.contains('quiet'))return quietMode();
  if(editor.open)return finish();
  if(document.body.classList.contains('drawer'))return drawer();
  if(query.value){query.value='';render()}query.blur();return
 }
 if(panel.open)return;
 if(mod&&e.key==='Enter'&&editor.open){e.preventDefault();finish();return}
 if(editor.open)return;
 if(mod&&e.code==='KeyN'){e.preventDefault();openEditor();return}
 if((mod&&e.code==='KeyK')||(e.key==='/'&&e.target!==query)){e.preventDefault();drawer();query.focus();query.select()}
});
for(const d of [editor,panel]){
 d.oncancel=e=>{e.preventDefault();if(!popup.hidden)closePopup();else if(d===editor)finish();else closePanel()};
 d.addEventListener('pointerdown',e=>{
  if(e.target!==d)return;
  const r=d.getBoundingClientRect();
  if(e.clientX<r.left||e.clientY<r.top||e.clientX>r.right||e.clientY>r.bottom){
   e.preventDefault();
   if(!popup.hidden)closePopup();else if(d===editor)finish();else closePanel()
  }
 })
}
window.addEventListener('resize',()=>{
 if(innerWidth>1040&&document.body.classList.contains('drawer'))drawer();
 closePopup();if(editor.open)resizeEditor()
});
window.addEventListener('scroll',closePopup,{passive:true});
window.addEventListener('storage',e=>{
 if(e.key!==key||failed||!e.newValue||lastRaw===e.newValue)return;
 const next=JSON.parse(e.newValue);
 if(edit&&edit.status!=='trash'&&JSON.stringify(get(edit.id))!==JSON.stringify(next.notes.find(n=>n.id===edit.id))){
  edit.id=uid();historyStack=[];forward=[];toast('الملاحظة اتغيّرت في تبويب تاني. تعديلك الجاي هيتحفظ في نسخة منفصلة.')
 }
 db=next;lastRaw=e.newValue;render();
});
window.addEventListener('beforeunload',e=>{if(failed){e.preventDefault();e.returnValue=true}});
setInterval(()=>$$('time[data-ts]').forEach(t=>t.textContent=when(+t.dataset.ts)),60000);
$$('[data-i]').forEach(el=>el.innerHTML=icon(el.dataset.i));
load();applyPrefs(false);render();
if('serviceWorker' in navigator&&location.protocol.startsWith('http')){
 navigator.serviceWorker.register('./sw.js').catch(()=>{});
}

