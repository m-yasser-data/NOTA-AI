'use strict';
const collections=(()=>{
 function stats(notes,day){
  const tasks=notes.flatMap(n=>(n.tasks||[]).filter(t=>t.text.trim()));
  return {total:notes.length,pinned:notes.filter(n=>n.pin).length,tagged:new Set(notes.filter(n=>n.tag).map(n=>n.tag)).size,
   steps:tasks.length,done:tasks.filter(t=>t.done).length,late:notes.filter(n=>n.due&&n.due<day&&n.goal!=='achieved').length,
   dated:notes.filter(n=>n.due).length};
 }
 function monthGroups(notes){
  const map=new Map();
  for(const n of notes){
   const d=new Date(n.updated);const key=d.getFullYear()+'-'+d.getMonth();
   if(!map.has(key))map.set(key,{label:d.toLocaleDateString('ar-EG',{month:'long',year:'numeric'}),notes:[]});
   map.get(key).notes.push(n)
  }
  return [...map.values()]
 }
 const count=(n,label)=>`<div><b dir="ltr">${n}</b><span>${esc(label)}</span></div>`;
 const panel=(mode,title,desc,symbol,items,action,extra='')=>`<section class="collectionHero collection-${mode}"><div class="collectionLead">
   <div class="collectionHeading"><span class="collectionMark">${icon(symbol,false,30)}</span><div><h2>${esc(title)}</h2><p>${esc(desc)}</p></div></div>
   <div class="collectionStats">${items.map(([n,label])=>count(n,label)).join('')}</div>${extra}
   ${action}</div><div class="collectionArt" aria-hidden="true">${icon(symbol,false,112)}</div></section>`;
 function render(search){
  const el=$('#collectionSpace'),footer=$('#sectionReturn');
  footer.hidden=page==='all';el.hidden=!['favorite','archive'].includes(page)||search;
  if(el.hidden){el.innerHTML='';return}
  const fav=page==='favorite',notes=db.notes.filter(n=>fav?n.status==='active'&&n.fav:n.status==='archive'),s=stats(notes,dayKey(Date.now()));
  el.innerHTML=panel(page,fav?'مختاراتك':'محفوظاتك',fav?'الملاحظات اللي تهمّك، في مكان واحد.':'ارجع للملاحظات القديمة أو استرجعها لملاحظاتك النشطة.',fav?'heart':'archive',
   fav?[[s.total,'مفضلة'],[s.pinned,'مثبّتة'],[s.tagged,'تصنيفات']]:[[s.total,'مؤرشفة'],[s.tagged,'تصنيفات'],[s.steps-s.done,'مهام مفتوحة']],
   fav?'<button class="primary" data-action="new">'+icon('plus',false,18)+'ملاحظة مفضلة جديدة</button>':'<button class="secondary" data-action="page" data-val="all">تصفّح ملاحظاتي</button>')
 }
 function goalHero(stage,notes){
  const s=stats(notes,dayKey(Date.now())),consider=stage==='consider',plan=stage==='plan';
  const label=consider?'أفكار تستاهل فرصة':plan?'خطتك على أرض الواقع':'رحلة إنجازاتك';
  const desc=consider?'اكتب الفكرة وافهم دوافعك قبل ما تاخد قرار.':plan?'قسّم هدفك لخطوات، حدّد مواعيد، وتابع التنفيذ.':'احتفظ باللي وصلت له وبالدروس اللي اتعلّمتها.';
  const nums=consider?[[s.total,'أفكار'],[s.tagged,'مجالات']]:plan?[[s.total,'أهداف قيد التخطيط'],[s.done,'خطوات مكتملة'],[s.late,'أهداف متأخرة']]:[[s.total,'إنجازات'],[s.done,'خطوات مكتملة'],[s.tagged,'مجالات']];
  const percent=s.steps?Math.round(s.done/s.steps*100):0;
  const progress=plan?`<div class="collectionProgress"><div><span>تقدّم خطوات أهدافك</span><b dir="ltr">${percent}%</b></div><progress value="${s.done}" max="${s.steps||1}"></progress></div>`:'';
  return panel(stage,label,desc,stages[stage].symbol,nums,'<button class="primary" data-action="newGoal">'+icon('plus',false,18)+(consider?'أضف فكرة':plan?'أضف هدف وخطوات':'سجّل إنجاز')+'</button>',progress)
 }
 function dateLabel(ts){return ts?new Date(ts).toLocaleDateString('ar-EG',{year:'numeric',month:'long',day:'numeric'}):''}
 function cardDetail(n){
  if(page==='archive')return '<div class="collectionCardAction"><span>'+icon('archive',false,16)+' محفوظة في الأرشيف</span><button class="secondary" data-action="archive">'+icon('restore',false,17)+'استرجاع</button></div>';
  if(page==='favorite')return '';
  if(!isStage(page))return '';
  if(page==='consider')return '<div class="collectionCardAction"><span>'+icon('idea',false,16)+' فكرة قيد التفكير</span><button class="secondary" data-action="stageNext">ابدأ التخطيط</button></div>';
  if(page==='achieved')return '<div class="collectionCardAction"><span>'+icon('trophy',false,18)+' '+(n.achievedAt?'حقّقتها · '+esc(dateLabel(n.achievedAt)):'إنجاز مسجّل')+'</span></div>';
  const tasks=n.tasks.filter(t=>t.text.trim()),done=tasks.filter(t=>t.done).length,next=tasks.find(t=>!t.done);
  const late=n.due&&n.due<dayKey(Date.now());
  return `<div class="goalCardPlan"><div class="collectionProgress"><div><span>${arNum(done)} من ${arNum(tasks.length)} خطوات</span><b dir="ltr">${tasks.length?Math.round(done/tasks.length*100):0}%</b></div><progress value="${done}" max="${tasks.length||1}"></progress></div>
    <div class="goalNext"><small>الخطوة التالية</small><button class="cut" dir="auto" data-action="open">${esc(next?.text||(!tasks.length?'حدّد أول خطوة':'راجع الهدف وسجّل تحقيقه'))}</button></div>
    <div class="collectionCardAction"><span class="${late?'danger':''}">${icon('calendar',false,16)}${n.due?esc(n.due):'بدون موعد'}</span><button class="secondary" data-action="stageNext">حقّقتها</button></div></div>`
 }
 return {stats,monthGroups,render,goalHero,cardDetail}
})();
