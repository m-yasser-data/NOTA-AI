'use strict';
Object.assign(strokes,{
 target:'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 6-6m0 0V3l3-2v3h2l-2 2Z',
 idea:'M9 18c0-4-4-4.5-4-9a7 7 0 1 1 14 0c0 4.5-4 5-4 9ZM10 22h4M12 17v-6m-2-2 2 2 2-2',
 flag:'M5 22V3c6-4 8 4 15 0v11c-7 4-9-4-15 0',
 trophy:'M6 3h12v5q0 7-6 7T6 8ZM6 5H2q0 6 5 6m11-6h4q0 6-5 6m-5 4v5m-4 1h8',
 calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm2-3v6m10-6v6M3 11h18M8 16h2m4 0h2',
 bell:'M4 17h16l-1.5-3V9.5a6.5 6.5 0 0 0-13 0V14ZM10 21q2 2 4 0',
 drive:'M9 3h6l7 12-3 6H5l-3-6Zm0 0 7 12M5 21 15 3M2 15h20'
});
const stages={
 consider:{label:'بفكّر فيها',symbol:'idea',color:'yellow',art:'bulb',title:'إيه اللي نفسك تجرّبه؟',body:'إيه اللي مشجّعك؟ وإيه اللي مخلّيك متردّد؟',empty:'اكتب الفكرة براحتك. لما تقرّر تبدأ، انقلها لمرحلة التخطيط.',next:'plan',move:'ابدأ التخطيط'},
 plan:{label:'بخطّط أحققها',symbol:'flag',color:'lilac',art:'planner',title:'خلّي لهدفك أول خطوة',body:'هتبدأ بإيه؟ وإمتى تقدر تعمل أول خطوة؟',empty:'قسّم هدفك لمهام صغيرة وحدّد ميعاد لأول خطوة.',next:'achieved',move:'حقّقت الهدف'},
 achieved:{label:'حقّقتها',symbol:'trophy',color:'mint',art:'mug',title:'احتفل باللي حقّقته',body:'إيه اللي ساعدك توصل؟ وإيه أهم حاجة اتعلّمتها؟',empty:'لما توصل لهدف، انقله هنا أو سجّل إنجاز سابق.',next:'plan',move:'ارجع للتخطيط'}
};
const isStage=s=>typeof s==='string'&&Object.hasOwn(stages,s);
let lastStage='consider',showTags=false;
function addNewTags(data){
 if(data.goalTagsAdded)return false;
 for(const [name,c] of [['شغل',5],['صحة ورياضة',3],['تطوير ذاتي',4],['فلوس',1],['هوايات',2]]){
  if(!data.tags.some(t=>normalized(t.name)===normalized(name)))data.tags.push({name,c,id:uid()})
 }
 data.goalTagsAdded=true;return true
}
function tagsShown(){
 const limit=4,btn=$('#moreTags');
 btn.hidden=db.tags.length<=limit;btn.setAttribute('aria-expanded',showTags);
 btn.innerHTML=icon('down',false,17)+(showTags?'عرض أقل':'كل التصنيفات ('+arNum(db.tags.length)+')');
 if(showTags||btn.hidden)return db.tags;
 const first=db.tags.slice(0,limit),chosen=tag(page);
 if(chosen&&!first.includes(chosen))first[limit-1]=chosen;
 return first
}
function goalNav(active){
 const count=active.filter(n=>isStage(n.goal)).length;
 return `<button class="nav" data-action="page" data-val="${lastStage}" ${isStage(page)?'aria-current="page"':''}>${icon('target')}أهدافي${count?'<span class="count">'+arNum(count)+'</span>':''}</button>`
}
function goalDefaults(s){return isStage(s)?{goal:s,art:stages[s].art,color:stages[s].color,list:s==='plan'}:{}}
function stageBadge(n){
 const s=stages[n.goal];
 return `<span class="stageBadge">${icon(s.symbol,false,15)}${s.label}</span>`
}
function hill(){
 return `<svg class="g-hill" aria-hidden="true" viewBox="0 0 295 180" stroke="#302a42" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round">
 <ellipse cx="149" cy="160" rx="125" ry="8" stroke="none" fill="#9474d0" opacity=".23"/>
 <path d="M37 67q-15-1-10-11 3-7 14-5 4-18 20-16 16 0 19 17 19-2 15 10-1 5-15 5ZM204 84q-15-2-7-10 3-4 10-3 4-13 15-13t15 12q13-1 13 8 0 6-9 6Z" fill="#fffdf9"/>
 <path d="M152 74l5-66" stroke-width="4"/>
 <path d="M157 10c22-13 36 14 61 2l-11 15 8 16c-22 13-38-16-61-2Z" fill="#ff9179"/>
 <path d="M158 32c17-7 30 12 51 6" stroke="#ffd699" stroke-width="4"/>
 <path d="M29 155 82 91q11-14 22 1l48 63Z" fill="#aa90ef"/>
 <path d="M67 155l75-90q11-14 23 0l74 90Z" fill="#9770f4"/>
 <path d="M153 61 129 154H71l72-88Z" fill="#c4afff" stroke="none"/>
 <path d="m116 96 26-31q11-14 23 0l24 30q-8 9-18 0l-9 9-15-9q-13 17-19 2l-6 3Z" fill="#fffefa"/>
 <path d="M129 155q50-36 89-40 22-2 50 40Z" fill="#73d5b8"/>
 <path d="M23 157q23-57 93-26t108 26Z" fill="#a1e8cb"/>
 <path d="M13 158h267M65 119l-5-20m-1 11-8-5m176 24 7-6m-3 20 10-12"/>
 <path d="M47 151q7-22 19 0m13-6q3-14 12-1" stroke="#359778" stroke-width="4"/>
 <path d="M107 153c50-8 15-32 47-40" stroke-dasharray="5 7"/>
 ${star(255,36,1.14)}${star(111,23,.87,'#ffce61')}${star(28,100,.78,'#fff')}
 </svg>`
}
function renderGoalSpace(search){
 const el=$('#goalSpace');el.hidden=!isStage(page);
 if(el.hidden){el.innerHTML='';return}
 const group=stages[page],active=db.notes.filter(n=>n.status==='active'&&isStage(n.goal));
 const has=active.some(n=>n.goal===page);
 const switcher=Object.entries(stages).map(([id,s])=>`<button data-action="page" data-val="${id}" aria-pressed="${page===id}">${icon(s.symbol,false,19)}<span>${s.label}</span><small>${arNum(active.filter(n=>n.goal===id).length)}</small></button>`).join('');
 el.innerHTML=`<div class="g-tabs" role="group" aria-label="مراحل الأهداف">${switcher}</div>`;
 if(search)return;
 if(!has)el.innerHTML+=`<div class="g-welcome" style="--g:var(--${group.color})"><div>
  <h2>${group.title}</h2><p>${group.empty}</p>
  <button class="primary" data-action="newGoal">${icon('plus',false,20)}${page==='achieved'?'سجّل إنجاز':'اكتب هدف'}</button>
  </div>${hill()}</div>`;
 if(page!=='achieved')el.innerHTML+=`<div class="g-tip">
   <span class="g-icon">${icon('spark',false,24)}</span>
   <div><h3>${page==='consider'?'فكّر مع مساعد NOTA':'خطّط مع مساعد NOTA'}</h3>
   <p><span class="when-off">ربط الـ API اختياري. </span>اكتب نبذة من غير أسماء. تفاصيل هدفك مش بتتبعت تلقائيًا.</p></div>
   <button data-action="goalChat"><span class="when-off">ربط API</span><span class="when-on">جلسة جديدة</span></button>
  </div>`
}
function renderGoalEdit(){
 const el=$('#goalEdit'),s=stages[edit.goal];
 el.hidden=!s||edit.status==='trash';
 $('#title').placeholder=s?'اسم الهدف':'العنوان';
 if(!edit.list)$('#body').placeholder=s?s.body:'اكتب اللي في بالك...';
 if(el.hidden){el.innerHTML='';return}
 const steps=edit.tasks.filter(t=>t.text.trim()),count=steps.filter(t=>t.done).length;
 el.innerHTML=`<div class="g-actions">
  <button data-action="stageMenu" title="تغيير مرحلة الهدف">${icon(s.symbol,false,17)}${s.label}${icon('down',false,15)}</button>
  <button data-action="schedule">${icon('calendar',false,17)}تذكير</button>
  <button data-action="stageNext">${s.move}</button>
  </div>
  ${edit.goal!=='achieved'?'<label class="d-due">تاريخ الهدف <input aria-label="تاريخ الهدف" type="date" value="'+esc(edit.due)+'" id="goalDate"></label>':''}
  ${edit.goal!=='achieved'?`<button class="g-reflect" data-action="reflect">${icon('spark',false,17)}${edit.goal==='plan'?'خطّط':'فكّر'} مع المساعد<span class="when-off"> · ربط API اختياري</span></button>`:''}
  ${edit.goal!=='achieved'?`<button class="g-reflect" data-action="desk" data-val="goalGuide">${icon('flag',false,17)}الدافع وأول خطوة</button>`:edit.achievedAt?`<div class="g-progress">حقّقتها يوم ${new Date(edit.achievedAt).toLocaleDateString('ar-EG')}</div>`:''}
  ${steps.length?`<div class="g-progress"><progress value="${count}" max="${steps.length}"></progress>أنجزت ${arNum(count)} من ${arNum(steps.length)} · ${arNum(Math.round(count/steps.length*100))}٪</div>`:''}`
}
function goalAction(action,value,el,n){
 if(action==='moreTags'){showTags=!showTags;nav();return}
 if(action==='newGoal')return openEditor();
 if(!n||n.status==='trash')return;
 if(action==='stageMenu'){
  const anchor=el.isConnected&&!popup.contains(el)?el:editor.open?$('#editor [data-action=more]'):$('.card[data-id="'+n.id+'"] .more');
  menuNote=n.id;
  const items=Object.entries(stages).map(([id,s])=>row('stageSelect',s.symbol,s.label,id,id===n.goal)).join('');
  return menu(anchor,'<h3>مرحلة الهدف</h3>'+items+(isStage(n.goal)?'<hr>'+row('stageSelect','note','ملاحظة عادية',''):''))
 }
 const stage=action==='stageNext'?stages[n.goal].next:value;
 if(stage&&!isStage(stage))return;
 if((n.goal||'')===stage)return;
 if(editor.open){
  snapshot();edit.goal=stage;
  if(stage==='plan'&&!edit.list&&!edit.tasks.length){edit.list=true;renderTasks()}
  editorStyle();commit();
  if(stage==='achieved')toast('مبروك! سجّلت إنجاز جديد.');
  return
 }
 timeline.put(n,true);const was=n.achievedAt||0,prev=n.goal||'';n.goal=stage;n.achievedAt=stage==='achieved'?Date.now():0;n.updated=Date.now();n.sample=false;save();render();
 toast(stage?'اتنقل إلى «'+stages[stage].label+'»':'رجعت ملاحظة عادية',()=>{const item=get(n.id);if(item){item.achievedAt=was;item.goal=prev;save();render()}})
}

