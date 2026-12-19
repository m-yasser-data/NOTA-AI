'use strict';
Object.assign(strokes,{
 kanban:'M3 5h5v14H3zM10 5h5v8h-5zM17 5h4v11h-4z',
 table:'M3 4h18v16H3zM3 10h18M3 15h18M10 4v16',
 templates:'M3 4h7v6H3zM14 4h7v6h-7zM3 14h7v6H3zM14 17h7m-3.5-3.5v7',
 relation:'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2'
});
const workspace=(()=>{
 const phases=[['','لسه هبدأ'],['doing','شغّال عليها'],['done','خلصت']];
 const stage=n=>phases.find(([v])=>v===n.phase)?.[0]||'';
 const refs=n=>Array.isArray(n.refs)?[...new Set(n.refs.filter(x=>typeof x==='string'&&/^[a-z0-9]{1,64}$/.test(x)&&x!==n.id))].slice(0,100):[];
 const fields=n=>({phase:stage(n),refs:refs(n),parentId:typeof n.parentId==='string'&&/^[a-z0-9]{1,64}$/.test(n.parentId)&&n.parentId!==n.id?n.parentId:'',asTemplate:!!n.asTemplate});
 const progress=n=>{
  const tasks=n.tasks.filter(t=>t.text.trim()),count=tasks.filter(t=>t.done).length;
  return tasks.length?`<span class="wk-progress">${icon('tasks',false,16)} ${arNum(count)} من ${arNum(tasks.length)}</span>`:''
 };
 const chooser=(n,k,label,v,options)=>`<select aria-label="${label} · ${esc(titleOf(n).slice(0,90))}" data-prop="${k}">${options.map(([id,title])=>`<option value="${esc(id)}" ${id===v?'selected':''}>${esc(title)}</option>`).join('')}</select>`;
 const phasePicker=n=>chooser(n,'phase','حالة',stage(n),phases);
 const due=n=>`<input type="date" data-prop="due" aria-label="موعد · ${esc(titleOf(n).slice(0,90))}" value="${esc(n.due||'')}" class="${n.due&&n.due<dayKey(Date.now())&&stage(n)!=='done'?'late':''}">`;
 const noteTitle=n=>`<button data-wopen="${n.id}" class="wk-title"><span dir="auto">${esc(titleOf(n))}</span>${n.pin?icon('pin',false,16):''}</button>`;
 let sortBy='',reverse=false,dragged='',lane='',filterKey=null;
 function show(notes){
  const table=prefs.view==='table';
  const groups=phases.map(([v,label])=>({v,label,notes:notes.filter(n=>stage(n)===v)}));
  const filter=JSON.stringify([page,query.value,$('#searchTag').value,$('#searchKind').value,$('#searchTime').value]);
  if(filter!==filterKey){filterKey=filter;lane=groups.find(g=>g.notes.length)?.v||''}
  const heading=`<div class="wk-titlebar"><div><h2>${table?'جدول الملاحظات':'لوحة المشاريع'}</h2><small>${table?'عدّل الخانات مباشرة أو اضغط على عنوان العمود للترتيب.':'اسحب الملاحظة أو اختار حالتها. حالة اللوحة مستقلة عن إنجاز المهام والأهداف.'}</small></div><button class="secondary" data-action="desk" data-val="templates">${icon('templates',false,18)}القوالب</button></div>`;
  const order=table?notes.slice():notes;
  if(table&&sortBy){
   const value=n=>({title:titleOf(n),phase:phases.findIndex(([v])=>v===stage(n)),tag:tag(n.tag)?.name||'',due:n.due||'9999',updated:n.updated})[sortBy];
   order.sort((a,b)=>String(value(a)).localeCompare(String(value(b)),'ar',{numeric:true})*(reverse?-1:1))
  }
  const tableHTML=()=>`<div class="wk-scroll"><table><thead><tr>${[['title','الملاحظة'],['phase','الحالة'],['tag','التصنيف'],['due','الموعد'],['updated','آخر تعديل']].map(([id,name])=>`<th scope="col" aria-sort="${sortBy===id?reverse?'descending':'ascending':'none'}"><button data-wsort="${id}">${name} ${id===sortBy?reverse?'↓':'↑':'↕'}</button></th>`).join('')}</tr></thead>
   <tbody>${order.map(n=>`<tr data-wid="${n.id}"><td>${noteTitle(n)}${progress(n)}</td><td>${phasePicker(n)}</td><td>${chooser(n,'tag','تصنيف',n.tag,[['','بدون تصنيف'],...db.tags.map(t=>[t.id,t.name])])}</td><td>${due(n)}</td><td>${esc(when(n.updated))}</td></tr>`).join('')}</tbody></table></div>`;
  const lanes=()=>`<div class="wk-tabs" role="group" aria-label="أعمدة اللوحة">${groups.map(g=>`<button data-tab="${g.v}" aria-pressed="${g.v===lane}">${g.label} <span>${arNum(g.notes.length)}</span></button>`).join('')}</div><div class="wk-lanes">${groups.map(g=>`<div class="wk-lane ${g.v===lane?'chosen':''}" data-lane="${g.v}"><div class="wk-heading"><i></i><h3>${g.label}</h3><span>${arNum(g.notes.length)}</span><button class="icon" data-create="${g.v}" aria-label="إضافة ملاحظة في ${g.label}">${icon('plus',false,19)}</button></div>
   ${g.notes.map(n=>`<article data-wid="${n.id}" draggable="true">
    ${noteTitle(n)}${n.title.trim()&&n.body.trim()?`<p dir="auto">${esc(n.body.slice(0,180))}</p>`:''}
    <div class="wk-info">${tag(n.tag)?`<span class="pill">${dot(tag(n.tag).c)}${esc(tag(n.tag).name)}</span>`:''}${progress(n)}</div>
    <div class="wk-properties">${phasePicker(n)}${due(n)}</div></article>`).join('')||'<p class="wk-empty">مفيش ملاحظات هنا لسه</p>'}
   </div>`).join('')}</div>`;
  const x=board.querySelector('.wk-scroll')?.scrollLeft||0;
  board.innerHTML=heading+(table?tableHTML():lanes());
  if(table)board.querySelector('.wk-scroll').scrollLeft=x
 }
 function update(id,k,v){
  const n=get(id);if(!n||n.status!=='active'||(n[k]||'')===v)return;
  if(k==='phase'?!phases.some(([x])=>x===v):k==='tag'?v&&!tag(v):k==='due'?v&&!/^\d{4}-\d\d-\d\d$/.test(v):true)return;
  const old=n[k]||'',sample=n.sample;
  if(k==='phase')lane=v;
  timeline.put(n,true);n[k]=v;n.updated=Date.now();n.sample=false;save();render();
  const stamp=n.updated;
  if(!failed)toast(k==='phase'?'الحالة اتغيّرت لـ «'+phases.find(([x])=>x===v)[1]+'»':'تم الحفظ',()=>{
   if(get(id)!==n||n.updated!==stamp)return;
   if(k==='phase')lane=old;
   n[k]=old;n.sample=sample;n.updated=Date.now();save();render()
  })
 }
 function relations(n){
  const el=$('#noteRelations');
  if(!el||!n)return;
  if(n.status!=='active'){el.hidden=true;$('#linkNotes').hidden=true;return}
  const current=refs(n),back=db.notes.filter(t=>t.status==='active'&&t.id!==n.id&&t.refs?.includes(n.id));
  const html=[['روابط',current.map(get).filter(x=>x?.status==='active')],['بتشير للملاحظة دي',back]].map(([title,items])=>items.length?`<div>${title} ${items.map(x=>`<button data-action="linkedNote" data-val="${x.id}">${icon('relation',false,15)}<bdi>${esc(titleOf(x).slice(0,45))}</bdi></button>`).join('')}</div>`:'').join('');
  if(el.innerHTML!==html)el.innerHTML=html;
  el.hidden=!html
 }
 function init(){
  board.addEventListener('click',e=>{
   const el=e.target.closest('[data-wopen],[data-wsort],[data-create],[data-tab]');if(!el)return;
   e.stopPropagation();const d=el.dataset;
   if('tab' in d){lane=d.tab;render();return}
   if(d.wopen)return openEditor(d.wopen);
   if(d.wsort){reverse=sortBy===d.wsort?!reverse:false;sortBy=d.wsort;render();return}
   openEditor();edit.phase=d.create
  });
  board.addEventListener('change',e=>{const el=e.target;if(el.dataset.prop)update(el.closest('[data-wid]').dataset.wid,el.dataset.prop,el.value)});
  board.ondragstart=e=>{
   const item=e.target.closest('article[data-wid]');
   if(!item)return;
   dragged=item.dataset.wid;e.dataTransfer.setData('application/x-nota',dragged);e.dataTransfer.effectAllowed='move'
  };
  const clear=()=>board.querySelectorAll('.wk-over').forEach(x=>x.classList.remove('wk-over'));
  board.ondragover=e=>{if(!dragged)return;const lane=e.target.closest('[data-lane]');clear();if(lane){e.preventDefault();lane.classList.add('wk-over')}};
  board.ondragend=()=>{clear();dragged=''};
  board.ondrop=e=>{const lane=e.target.closest('[data-lane]');if(!dragged||!lane)return;e.preventDefault();clear();update(dragged,'phase',lane.dataset.lane);dragged=''};
  setupDialogs()
 }
 document.addEventListener('DOMContentLoaded',init);
 return {show,fields,relations,get lane(){return lane},set lane(v){lane=v},clearSort(){sortBy='';reverse=false}}
})();

function setupDialogs(){
 const {frame,close,at,on,button,tile,error,tip,row}=desk;
 const starters=[
  ['خطة مشروع','حدّد النتيجة ووزّع الخطوات','flag','lilac','الهدف\n\nالنتيجة المطلوبة\n\nالموارد المتاحة\n\n',['تحديد نطاق المشروع','توزيع المسؤوليات','مراجعة النسخة الأولى'],'شغل','planner'],
  ['محضر اجتماع','رتّب النقاش والقرارات والمتابعة','talk','sky','الحاضرين\n\nمحاور النقاش\n\nالقرارات\n\n',['تحديد المسؤول عن كل قرار','إرسال الملخّص'],'شغل','books'],
  ['مراجعة الأسبوع','راجع الإنجازات واختار أولوياتك','stats','mint','إيه اللي أنجزته؟\n\nإيه اللي محتاج يتغيّر؟\n\nأولوياتي للأسبوع الجاي\n\n',['اختيار أهم ٣ مهام','تحديد وقت للراحة'],'تطوير ذاتي','mug'],
  ['فكرة محتوى','من الفكرة لحد النشر','idea','yellow','الفكرة الرئيسية\n\nالجمهور\n\nالمقدمة\n\nالنقاط المهمة\n\n',['كتابة المسودة','المراجعة','النشر'],'أفكار','bulb'],
  ['خطة سفر','احسب التكلفة وجهّز شنطتك','calendar','peach','الوجهة\n\nالتواريخ\n\nالميزانية\n\nالبرنامج اليومي\n\n',['تأكيد الحجز','تجهيز الأوراق','مراجعة الشنطة'],'سفر','plane'],
  ['يومياتي','اكتب عن يومك براحتك','pen','pink','حاجة بسطتني النهارده\n\nحاجة اتعلمتها\n\nحاجة عايز أعملها بكرة\n\n',[],'شخصي','mug']
 ];
 function templates(){
  const own=db.notes.filter(n=>n.status==='active'&&n.asTemplate);
  function preview(item,custom){
   const [title,,i,color,body,steps,category,art]=item;
   const use=()=>{
    const template=custom?get(custom.id):null;
    if(custom&&(!template?.asTemplate||template.status!=='active'||template.updated!==custom.updated))return templates();
    close();if(editor.open)finish();workspace.lane='';navigate('all');openEditor();
    Object.assign(edit,{title,body,color,art,phase:'',tag:db.tags.find(t=>t.name===category)?.id||'',tasks:steps.map(text=>({id:uid(),text,done:false})),list:!!steps.length});
    restoreFields();commit();$('#title').focus();$('#title').select()
   };
   frame('templates',`<h3 dir="auto">${esc(title)}</h3><div class="d-preview" dir="auto">${esc(body)}${steps.map(x=>'<div>☐ '+esc(x)+'</div>').join('')}</div>`+
    tip('هنعمل ملاحظة جديدة بمهام مفتوحة، من غير مواعيد أو مرفقات أو روابط.','note')+button(use,'استخدم القالب','plus','primary a-wide'),templates,'معاينة القالب')
  }
  frame('templates','<p>اختار قالب وراجعه قبل ما تبدأ. تقدر تعدّل كل حاجة بعدين.</p><h3>قوالب جاهزة</h3><div class="d-grid">'+
   starters.map(t=>tile(()=>preview(t),t[0],t[1],t[2],t[3])).join('')+'</div><h3>قوالبي</h3>'+
   (own.map(n=>tile(()=>preview([n.title,'','note',n.color,n.body,n.tasks.map(t=>t.text).filter(Boolean),tag(n.tag)?.name,n.art],n),titleOf(n),tag(n.tag)?.name||'قالب شخصي','note',n.color)).join('')||tip('من خيارات أي ملاحظة اختار «استخدام كقالب». تغييرات الأصل هتظهر هنا والنسخ اللي عملتها هتفضل مستقلة.','templates')),'')
 }
 on('templates',templates);
 on('templateFlag',()=>{
  const n=desk.source;if(!n)return close();
  const remove=!!n.asTemplate;
  frame('templateFlag',`<h3 dir="auto">${esc(titleOf(n))}</h3><p>${remove?'هنشيلها من مكتبة القوالب بس. الملاحظة نفسها والنسخ اللي عملتها هتفضل موجودة.':'هتلاقي الملاحظة في «قوالبي» طول ما هي نشطة، وأي تعديل عليها هيغيّر القالب. النسخ الجديدة هتبدأ بمهام مفتوحة.'}</p>`+
   button(()=>{
    if(editor.open){snapshot();edit.asTemplate=!remove;commit()}
    else{if(get(n.id)!==n)return close();n.asTemplate=!remove;n.sample=false;n.updated=Date.now();save();render()}
    close();if(!failed)toast(remove?'اتشالت من القوالب':'اتضافت لمكتبة القوالب')
   },remove?'إزالة من القوالب':'إضافة إلى قوالبي','templates','primary a-wide'),'')
 });
 on('references',()=>{
  const source=desk.source;
  if(!source||!meaningful(source))return frame('references',tip('اكتب عنوان أو نص قبل ربط الملاحظة.','pen'),'');
  const items=db.notes.filter(n=>n.id!==source.id&&n.status==='active');
  const chosen=new Set(workspace.fields(source).refs.filter(id=>items.some(x=>x.id===id)));
  const apply=()=>{
   if(chosen.size>100)return error('الحد الأقصى ١٠٠ رابط لكل ملاحظة.');
   if(editor.open&&edit.id!==source.id||!editor.open&&get(source.id)!==source)return error('الملاحظة اتغيّرت. افتحها من جديد.');
   if(editor.open)snapshot();
   source.refs=[...chosen].filter(id=>get(id)?.status==='active');
   if(editor.open)commit();else{source.sample=false;source.updated=Date.now();save();render()}
   close();if(!failed)toast('تم حفظ الروابط')
  };
  frame('references',`<p>اختار الملاحظات اللي عايز توصل لها من هنا. كل واحدة هتعرض رابط يرجّعك للملاحظة دي.</p>
   <input id="refQuery" type="search" class="field" aria-label="بحث في الروابط" placeholder="دوّر بالعنوان أو المحتوى">
   <div id="refResults"></div>`+button(apply,'حفظ الروابط','check','primary a-wide'),'');
  const paint=()=>{
   const q=at('refQuery').value.trim();
   at('refResults').innerHTML=items.filter(n=>!q||engine.score(n,q)>0).sort((a,b)=>Number(chosen.has(b.id))-Number(chosen.has(a.id))).map(n=>`<label><input type="checkbox" value="${n.id}" ${chosen.has(n.id)?'checked':''}><bdi>${esc(titleOf(n))}</bdi></label>`).join('')||'<p>مفيش ملاحظات مطابقة. جرّب تضيف ملاحظة تانية.</p>'
  };
  at('refQuery').oninput=paint;at('refResults').onchange=e=>{const c=e.target;if(c.checked)chosen.add(c.value);else chosen.delete(c.value)};paint()
 })
}
