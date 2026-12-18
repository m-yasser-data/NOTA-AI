'use strict';
const pages=(()=>{
 const {button,frame,at,row,on,close,go,error,tip}=desk;
 const active=()=>db.notes.filter(n=>n.status==='active');
 const headings=body=>Array.from(body.matchAll(/^(#{1,3})[ \t]+([^\n]+)$/gm),m=>({
  level:m[1].length,title:m[2].trim(),start:m.index,end:m.index+m[0].length
 })).filter(h=>h.title);
 function path(n,index){
  const seen=new Set([n.id]),out=[];
  while(n.parentId&&index.has(n.parentId)){
   if(seen.has(n.parentId))return null;
   n=index.get(n.parentId);out.push(n);seen.add(n.id)
  }
  return out.reverse()
 }
 function context(n){
  const current=n.status==='active',notes=current?active():[],index=new Map(notes.map(x=>[x.id,x]));
  const trail=path(n,index)||[],children=notes.filter(x=>x.parentId===n.id&&x.id!==n.id);
  const link=x=>`<button data-action="linkedNote" data-val="${esc(x.id)}"><bdi>${esc(titleOf(x).slice(0,80))}</bdi></button>`;
  const date=n.due?new Date(n.due+'T12:00:00'):null;
  const deadline=date&&Number.isFinite(+date)&&!n.goal?'<span class="pDeadline">'+icon('calendar',false,16)+' موعد '+date.toLocaleDateString('ar-EG',{dateStyle:'long'})+'</span>':'';
  $('#pageTrail').innerHTML=(trail.length?trail.map(link).join(' ‹ ')+' ‹ الصفحة الحالية':'')+deadline;
  $('#subPages').innerHTML=children.length?`<strong>صفحات فرعية · ${arNum(children.length)}</strong>${children.map(link).join('')}`:'';
  $('.pageBar [data-val=tree]').hidden=!current;
  $('.pageBar').hidden=n.status==='trash'
 }
 function create(fields){
  close();if(editor.open)finish();
  navigate('all');openEditor();Object.assign(edit,fields);restoreFields();commit();$('#body').focus()
 }
 function options(items,selected){
  return items.map(x=>`<option value="${esc(x.id)}" ${x.id===selected?'selected':''}>${esc(titleOf(x).slice(0,85))}${x.due?' · '+esc(x.due):''}</option>`).join('')
 }
 function saveEdit(){
  commit();
  if(failed){error('تعذّر الحفظ على الجهاز.');return false}
  return true
 }
 on('tree',()=>{
  const n=edit;
  if(!n||n.status!=='active')return;
  const notes=active();
  const blocked=new Set([n.id]),subtree=new Map();
  for(const x of notes){
   if(!subtree.has(x.parentId))subtree.set(x.parentId,[]);
   subtree.get(x.parentId).push(x.id)
  }
  for(const id of blocked)for(const child of subtree.get(id)||[])blocked.add(child);
  const candidates=notes.filter(x=>!blocked.has(x.id));
  const children=notes.filter(x=>x.parentId===n.id&&x.id!==n.id);
  const add=()=>{
   const title=at('pTitle').value.trim();
   if(!title)return error('اكتب اسم الصفحة الفرعية.');
   if(!meaningful(n)){snapshot();n.title='صفحة رئيسية';$('#title').value=n.title;auto($('#title'))}
   if(!saveEdit())return;
   create({title,tag:n.tag,parentId:n.id})
  };
  const move=()=>{
   if(!meaningful(n))return error('اكتب عنوان أو نص للملاحظة الأول.');
   const id=at('pParent').value;
   if(id&&(get(id)?.status!=='active'||!path(get(id),new Map(db.notes.map(x=>[x.id,x])))?.every(p=>p.id!==n.id)))return error('مينفعش تنقل الصفحة دي جوّه صفحة تابعة ليها.');
   snapshot();n.parentId=id;if(saveEdit())close()
  };
  frame('tree',`<label for="pTitle">صفحة جديدة جوّه «${esc(meaningful(n)?titleOf(n).slice(0,55):'صفحة رئيسية')}»</label>
   ${row('<input class="field" id="pTitle" maxlength="220" placeholder="مثلاً ميزانية المشروع">',button(add,'إنشاء','plus','primary'))}
   ${!meaningful(n)?tip('هنسمّي الصفحة الفاضية «صفحة رئيسية». تقدر تغيّر الاسم في أي وقت.','note'):''}
   ${children.map(x=>button(()=>{close();finish();openEditor(x.id)},titleOf(x).slice(0,70),'note','pLine')).join('')}
   <hr><label for="pParent">مكان الملاحظة الحالية</label>
   <select class="field" id="pParent"><option value="">صفحة مستقلة</option>${options(candidates,n.parentId)}</select>
   ${button(move,'حفظ المكان','relation','secondary a-wide')}
   <p class="small">لو أرشفت الصفحة الرئيسية أو نقلتها للسلة، هتفضل صفحاتها الفرعية متاحة لوحدها في ملاحظاتك.</p>`,'');
  at('pTitle').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();add()}}
 });
 function reveal(el,start,end=start){
  el.focus({preventScroll:true});el.setSelectionRange(start,end);
  const meter=el.cloneNode(false);
  meter.removeAttribute('id');meter.value=el.value.slice(0,start)+'ا';
  Object.assign(meter.style,{position:'absolute',visibility:'hidden',height:'0',minHeight:'0',width:el.offsetWidth+'px'});
  el.after(meter);
  const y=meter.scrollHeight-parseFloat(getComputedStyle(el).lineHeight);
  meter.remove();
  const area=$('#writing');
  area.scrollTop+=el.getBoundingClientRect().top-area.getBoundingClientRect().top+y-60
 }
 on('outline',()=>{
  const items=headings(edit.body);
  frame('outline',button('read','قراءة وطيّ الأقسام','book','secondary a-wide')+(items.length?items.map(h=>button(()=>{
   close();reveal($('#body'),h.end)
  },h.title,'','pLine','style="padding-inline-start:'+(h.level*16)+'px"')).join(''):
   `<p>ابدأ سطر بعلامة <bdi># </bdi> ومسافة قبل العنوان. استخدم علامتين أو تلاتة للعناوين الفرعية.</p>${button('commands','إضافة عنوان','plus','primary')}`),'')
 });
 on('commands',()=>{
  const el=$('#body'),start=el.selectionStart,end=el.selectionEnd;
  function insert(text,inline=false){
   close();snapshot();
   const prefix=inline||!start||el.value[start-1]==='\n'?'':'\n';
   const suffix=inline||end===el.value.length||el.value[end]==='\n'?'':'\n';
   el.setRangeText(prefix+text+suffix,start,end,'end');edit.body=el.value;auto(el);commit();
   reveal(el,start+prefix.length+text.length)
  }
  function todo(){
   close();snapshot();edit.list=true;edit.tasks.push({text:'',done:false});renderTasks(edit.tasks.length-1);editorStyle();commit()
  }
  const items=[
   ['عنوان رئيسي','h1 heading',()=>insert('# '),'#'],['عنوان فرعي','h2',()=>insert('## '),'##'],
   ['عنوان أصغر','h3',()=>insert('### '),'###'],['مهمة جديدة','todo task',todo,'☐'],
   ['قائمة نقطية','bullet',()=>insert('• '),'•'],['قائمة مرقمة','number',()=>insert('1. '),'1.'],
   ['اقتباس','quote',()=>insert('> '),'❞'],['فاصل','divider',()=>insert('────────\n'),'━'],
   ['تاريخ اليوم','date today',()=>insert(new Date().toLocaleDateString('ar-EG',{dateStyle:'long'}),true),'◷'],
   ...(edit.status==='active'?[['صفحة فرعية','page',()=>go('tree'),'↳']]:[]),
   ['فهرس العناوين','toc',()=>go('outline'),'☰'],['إدراج علامة /','slash',()=>insert('/',true),'/']
  ];
  frame('commands',`<input type="search" class="field" placeholder="ابحث عن أمر بالعربي أو بالإنجليزي" aria-label="ابحث عن أمر" id="pSearch">
   <div id="pCommands">${items.map(([label,keys,fn,symbol])=>`<button class="pLine" data-cmd="${keys}"><b dir="ltr">${symbol}</b>${label}<small dir="ltr">/${keys.split(' ')[0]}</small></button>`).join('')}</div>
   <p hidden id="pEmpty">مفيش أمر بالاسم ده.</p><p class="small">اكتب / في أول سطر جديد لفتح الأوامر. علامات العناوين بتفضل ظاهرة في النص.</p>`,'');
  const input=at('pSearch'),buttons=[...at('pCommands').children];
  buttons.forEach((b,i)=>b.onclick=items[i][2]);
  input.oninput=()=>{
   const q=input.value.trim().replace(/^\//,'').toLowerCase();
   buttons.forEach((b,i)=>b.hidden=!(items[i][0]+' '+items[i][1]).includes(q));
   at('pEmpty').hidden=buttons.some(b=>!b.hidden)
  };
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();buttons.find(b=>!b.hidden)?.click()}};
  if(matchMedia('(pointer:fine)').matches)input.focus()
 });
 editor.addEventListener('beforeinput',e=>{
  const el=e.target;
  if(el.id!=='body'||!e.cancelable||e.isComposing||e.inputType!=='insertText'||e.data!=='/'||el.selectionStart!==el.selectionEnd||editor.classList.contains('quiet'))return;
  if(el.selectionStart&&el.value[el.selectionStart-1]!=='\n')return;
  e.preventDefault();desk.show('commands',edit)
 });

 function monthGrid(key){
  const [year,month]=key.split('-').map(Number);
  const day=n=>new Date(year,month-1,n,12);
  const blanks=(day(1).getDay()+1)%7;
  return Array.from({length:blanks+new Date(year,month,0).getDate()},(_,i)=>i<blanks?'':dayKey(day(i-blanks+1)))
 }
 function calendar(selected=dayKey(Date.now())){
  const date=new Date(selected+'T12:00:00'),today=dayKey(Date.now());
  const label=(d,options)=>d.toLocaleDateString('ar-EG',options);
  const shift=step=>calendar(dayKey(new Date(date.getFullYear(),date.getMonth()+step,1,12)));
  const byDay=new Map(),notes=active();
  for(const n of notes)if(n.due){
   if(!byDay.has(n.due))byDay.set(n.due,[]);
   byDay.get(n.due).push(n)
  }
  const taskDays=new Map();
  for(const n of notes)for(const t of n.tasks)if(!t.done&&t.due&&t.text.trim()){
   if(!taskDays.has(t.due))taskDays.set(t.due,[]);
   taskDays.get(t.due).push({n,t})
  }
  const scheduled=taskDays.get(selected)||[];
  const items=byDay.get(selected)||[],other=notes.filter(n=>n.due!==selected);
  function assign(n,day){
   if(!n||get(n.id)!==n||n.status!=='active')return error('الملاحظة اتغيّرت. افتح التقويم من جديد.');
   timeline.put(n,true);n.due=day;n.updated=Date.now();n.sample=false;save();render();calendar(day||selected);
   if(failed)error('تعذّر حفظ الموعد على الجهاز.')
  }
  const days=monthGrid(selected).map(key=>{
   if(!key)return '<span></span>';
   const count=(byDay.get(key)?.length||0)+(taskDays.get(key)?.length||0),day=+key.slice(-2);
   const text=label(new Date(key+'T12:00:00'),{dateStyle:'long'})+(count?' · '+arNum(count)+' '+(count>2&&count<=10?'مواعيد':'موعد'):'');
   return button(()=>calendar(key),arNum(day),'','pDay',`aria-label="${esc(text)}" aria-pressed="${selected===key}" ${key===today?'aria-current="date"':''} ${count?'data-busy':''}`)
  }).join('');
  const add=()=>{
   const title=at('pNewTitle').value.trim();
   if(!title)return error('اكتب عنوان الملاحظة.');
   create({title,due:selected})
  };
  frame('calendar',`<div class="pMonth">
   ${button(()=>shift(-1),'‹','','secondary','aria-label="الشهر السابق"')}<strong>${label(date,{year:'numeric',month:'long'})}</strong>
   ${button(()=>shift(1),'›','','secondary','aria-label="الشهر التالي"')}${button(()=>calendar(),'اليوم','','a-link')}</div>
   <div class="pGrid">${['س','ح','ن','ث','ر','خ','ج'].map(d=>'<strong>'+d+'</strong>').join('')}${days}</div>
   <h3>${label(date,{weekday:'long',month:'long',day:'numeric'})} · ${arNum(items.length+scheduled.length)}</h3>
   ${scheduled.map(({n,t})=>button(()=>taskHub.details(n,t),[t.at,t.text].filter(Boolean).join(' · '),'tasks','pLine')).join('')}
   ${items.length?items.map((n,i)=>`<div class="pEvent">
    ${button(()=>{close();openEditor(n.id)},titleOf(n).slice(0,88),n.phase==='done'?'tasks':'note','pLine')}
    <input aria-label="تغيير موعد ${esc(titleOf(n).slice(0,50))}" type="date" class="field" id="pDue${i}" value="${selected}">
    ${button(()=>assign(n,''),'إلغاء الموعد','','a-link')}</div>`).join(''):scheduled.length?'':'<p class="small">مفيش ملاحظات بموعد في اليوم ده.</p>'}
   ${row('<input id="pNewTitle" aria-label="عنوان ملاحظة جديدة" placeholder="ملاحظة لليوم المحدد" class="field" maxlength="220">',button(add,'إنشاء','plus','primary'))}
   ${other.length?row(`<select class="field" id="pExisting" aria-label="اختار ملاحظة"><option value="">اختار ملاحظة موجودة</option>${options(other,'')}</select>`,button(()=>{
    const id=at('pExisting').value;
    if(!id)return error('اختار ملاحظة الأول.');
    assign(other.find(n=>n.id===id),selected)
   },'تحديد الموعد','','secondary','id="pAssign"')):''}
   <p class="small">النقطة تحت اليوم معناها إن فيه موعد. التقويم ده خاص بملاحظات نوتة، وتغيير الموعد هنا مش بيغيّر أحداث Google.</p>`,'');
  if(at('pExisting'))at('pExisting').onchange=()=>at('pAssign').textContent=get(at('pExisting').value)?.due?'نقل الموعد':'تحديد الموعد';
  at('pNewTitle').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();add()}};
  items.forEach((n,i)=>at('pDue'+i).onchange=e=>{if(e.target.value)assign(n,e.target.value)})
 }
 on('calendar',()=>calendar());
 return {context,monthGrid,path,headings}
})();

