'use strict';
desk.on('day',()=>{
 const {frame,close,button,tip,at,row,active,error}=desk;
 const now=Date.now(),start=new Date(Math.ceil((now+60000)/900000)*900000);
 if(start.getHours()>=22){start.setDate(start.getDate()+1);start.setHours(9,0,0,0)}
 const pad=n=>String(n).padStart(2,'0'),clock=n=>pad(Math.floor(n/60))+':'+pad(n%60),mins=s=>s.split(':').map(Number).reduce((h,m)=>h*60+m);
 const date=dayKey(start);
 const config={date,start:clock(start.getHours()*60+start.getMinutes()),end:'23:00',rest:'5',busyStart:'',busyEnd:''};
 const candidates=[];
 for(const n of active()){
  if(n.planDay||n.goal==='achieved')continue;
  const list=n.tasks.filter(t=>!t.done&&t.text.trim()).map(t=>({text:t.text,task:t}));
  if(!n.list)list.push(...engine.extract(n.body).map(text=>({text})));
  if(!list.length&&n.goal==='plan'&&!n.tasks.length)list.push({text:titleOf(n)});
  for(const it of list)candidates.push({...it,source:n,why:titleOf(n).slice(0,42),rank:taskKit.rank(it.task||it,n)})
 }
 const seen=new Set(),entries=candidates.sort((a,b)=>b.rank-a.rank).filter(x=>{const k=normalized(x.text);if(seen.has(k))return false;seen.add(k);return true}).map((x,i)=>({...x,duration:25,chosen:i<5}));
 function form(){
  const field=(id,label,type='time',attrs='required')=>`<label class="a-field">${label}<input id="agenda-${id}" class="field" type="${type}" value="${esc(config[id])}" ${attrs}></label>`;
  frame('day',`<p>${entries.length?'العاجل والمثبّت وأهدافك المفتوحة الأول. اختار المهام وعدّل ترتيبها.':'ضيف مهمة صغيرة، أو اكتب قائمة مهام في ملاحظاتك.'}</p>
   <div class="d-pair">${field('date','اليوم','date','min="'+dayKey(now)+'" required')}${field('rest','الراحة بالدقايق','number','min="0" max="90" required')}
   ${field('start','من الساعة')}${field('end','لحد الساعة')}</div>
   <details ${config.busyStart?'open':''}><summary>عندك ميعاد ثابت؟ احجز وقته</summary>
   <div class="d-pair">${field('busyStart','بداية الموعد','time','')}${field('busyEnd','نهاية الموعد','time','')}</div></details>
   <div class="d-tasks">${entries.map((x,i)=>`<div>
   <label><input type="checkbox" data-pick="${i}" ${x.chosen?'checked':''}><span dir="auto">${esc(x.text)}<small>${esc(x.why)}</small></span></label>
   <div class="d-row"><select aria-label="مدة المهمة ${i+1}" data-duration="${i}">${[5,10,15,25,30,45,60,90].map(m=>`<option value="${m}" ${m===x.duration?'selected':''}>${arNum(m)} د</option>`).join('')}</select>${i?button(()=>move(i,-1),'↑','','icon','aria-label="تقديم المهمة '+(i+1)+'"'):''}${i<entries.length-1?button(()=>move(i,1),'↓','','icon','aria-label="تأخير المهمة '+(i+1)+'"'):''}</div></div>`).join('')}</div>
   <form id="addStep" class="d-row"><input id="stepText" class="field" required maxlength="300" placeholder="مهمة تانية…" aria-label="مهمة جديدة للخطة"><button class="secondary">إضافة</button></form>
   <p class="d-muted">نوتة مش بتقرأ تقويمك. ضيف الوقت المحجوز بنفسك.</p>${button(preview,'اعرض الخطة','rise','primary a-wide')}`);
  for(const k in config)at('agenda-'+k).oninput=e=>config[k]=e.target.value;
  desk.pane.querySelectorAll('[data-pick]').forEach(c=>c.onchange=()=>entries[c.dataset.pick].chosen=c.checked);
  desk.pane.querySelectorAll('[data-duration]').forEach(c=>c.onchange=()=>entries[c.dataset.duration].duration=+c.value);
  at('addStep').onsubmit=e=>{e.preventDefault();const text=at('stepText').value.trim();if(!text)return;entries.push({text,why:'مهمة جديدة',chosen:true,duration:25});form();at('stepText').focus()}
 }
 function move(i,n){[entries[i],entries[i+n]]=[entries[i+n],entries[i]];form();desk.pane.querySelector('[data-pick="'+(i+n)+'"]').scrollIntoView({block:'nearest'})}
 function preview(){
  for(const k in config)if(!at('agenda-'+k).reportValidity())return;
  if(!entries.some(x=>x.chosen))return error('اختار مهمة واحدة على الأقل.');
  const {start,end,date,busyStart:a,busyEnd:b,rest}=config;
  if(start>=end||!!a!==!!b||a&&a>=b)return error('راجع البداية والنهاية والوقت المحجوز.');
  const plan=calcAgenda(entries,mins(start),mins(end),+rest,a?[[mins(a),mins(b)]]:[]);
  const range=x=>clock(x.from)+' – '+clock(x.to);
  const title='خطة '+new Date(date+'T12:00').toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'});
  const saveList=()=>{
   const tasks=plan.slots.map(x=>{
    if(x.task&&!x.task.id)x.task.id=uid();
    return {id:x.task?.id||uid(),text:'\u2066'+range(x)+'\u2069'+' · '+x.text,done:false}
   });
   const n={...fresh(),title,planDay:date,color:'sky',art:'planner',list:true,tasks,
    body:plan.later.length?'وقت تاني\n'+plan.later.map(x=>'• '+x.text).join('\n'):''};
   close();db.notes.unshift(n);save();navigate('all');openEditor(n.id)
  };
  frame('day',`<h3>${title}</h3>${a?tip('وقت محجوز من '+a+' إلى '+b,'clock'):''}
  ${plan.slots.map(x=>`<div class="d-slot"><strong dir="ltr">${range(x)}</strong><span dir="auto">${esc(x.text)}</span></div>`).join('')}
  ${plan.later.length?'<h3>وقت تاني</h3>'+plan.later.map(x=>'<p dir="auto">• '+esc(x.text)+'</p>').join(''):''}
  ${plan.slots.length?tip('إكمال مهمة جاية من قائمة هيعلّم عليها في الأصل. المهام المقترحة من نص عادي بتتحفظ في الخطة بس.','check')+button(saveList,'احفظ الخطة في ملاحظاتي','check','primary a-wide'):'<p>الوقت مش كفاية. ارجع وزوّد المدة المتاحة.</p>'}`,form)
 }
 form()
});
