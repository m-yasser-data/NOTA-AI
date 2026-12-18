'use strict';
Object.assign(strokes,{
 mic:'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11v1a7 7 0 0 0 14 0v-1M12 19v3m-3 0h6',
 speaker:'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8m3-11q6 7 0 14',
 stop:'M5 5h14v14H5z',
 rise:'M2 18h20M5 21h14M6 15a6 6 0 0 1 12 0M12 2v4M2 9l2 2m16 0 2-2M9 5l3-3 3 3',
 talk:'M21 11c0 6-6 10-13 7l-6 2 2-6C0 3 19-2 21 11ZM8 10h8m-8 3h5',
 leaf:'M21 3Q5 2 4 12c-1 10 14 11 16 0ZM3 21 15 9',
 memory:'M9 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM21 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM14 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM9 6.5l6 1M7 9l3 6m3 0 4-5',
 rewind:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v5l3 2',
 cloud:'M7 19H6a5 5 0 0 1 0-10 6.5 6.5 0 0 1 13-.5A5.5 5.5 0 0 1 18 19h-1m-8-4 3-3 3 3m-3-3v9',
 plug:'M8 6V2m8 4V2M5 7h14v3a7 7 0 0 1-14 0Zm7 10v5',
 clip:'M19 11 10 20a5 5 0 0 1-7-7l10-10a4 4 0 0 1 6 6L9 19a2.5 2.5 0 0 1-3.5-3.5L15 6'
});
const normalized=s=>s.toLowerCase().replace(/[\u064b-\u065f\u0670ـ]/g,'').replace(/[آأإٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632));
const engine=(()=>{
 const stop=new Set('من في علي هو هي او انا دي ده الي بك ان مع اللي عن عايز عاوز حاجه عندي و كل ما كان يا مش اي ايه ليه دا عشان لازم فيها فيه بعد قبل ده عشان خلاص لما مهم جدا the and for is it of to on a'.split(' '));
 const aliases=new Map();
 const groups=['فلوس نقود مصاريف ميزانية مصروف مصروفات مدخرات مال توفير مصاري تكاليف تكلفة مرتب دفع حساب money budget','تسوق شراء اشتري اجيب مشتريات سوبرماركت سوق بقالة shopping','مذاكرة اذاكر دراسة امتحان امتحانات كلية جامعة محاضرات محاضرة دروس درس واجب واجبات تعليم study','شغل عمل وظيفة وظائف دوام مكتب work job','سفر اسافر رحلة رحلات سياحة اجازة مصيف طيران فندق تذاكر travel','صحة علاج دكتور طبيب كشف دواء عيادة مستشفى health','رياضة تمرين تمارين جيم لياقة مشي gym','موعد ميعاد مواعيد اجتماع مقابلة تذكير ميتنج meeting','قراءة كتب اقرا كتاب مكتبة رواية روايات read books','اهداف هدف خطة تخطيط خطط بلان انجاز goals plan','فكرة افكار اقتراحات ابداع ideas','مهام مهمة تاسك تاسكات مطلوب tasks todo','اهل عيلة عائلة اسرة family','مشروع مشاريع project','اكل طعام وجبة وجبات طبخ مطعم food','عاجل ضروري اولوية urgent','بكره غدا tomorrow','اليوم النهارده today'];
 const stem=w=>w.length>4?w.replace(/^(?:وال|بال|لل|ال)/,''):w;
 const tokens=t=>normalized(t).split(/[^\p{L}\p{N}]+/u).filter(w=>w.length>1&&!stop.has(w)).map(stem);
 groups.forEach((g,i)=>tokens(g).forEach(w=>aliases.set(w,'#'+i)));
 const keyFor=w=>aliases.get(w)||w;
 const weights=t=>{const m=new Map();for(const term of tokens(t)){const k=keyFor(term);m.set(k,(m.get(k)||0)+1)}return m};
 function near(a,b){
  if(Math.min(a.length,b.length)<4||Math.abs(a.length-b.length)>1)return false;
  if(a.length>b.length)return near(b,a);
  let e=0;
  for(let i=0,j=0;i<a.length;i++,j++){
   if(a[i]===b[j])continue;
   if(++e>1)return false;
   if(a.length!==b.length)i--
  }
  return true
 }
 let cache=new WeakMap();
 function doc(n){
  const text=plain(n)+' '+(tag(n.tag)?.name||'')+' '+(isStage(n.goal)?'هدف أهداف '+stages[n.goal].label:'');
  if(cache.get(n)?.text===text)return cache.get(n);
  const terms=tokens(text);
  const d={text,flat:normalized(text),title:normalized(n.title),terms:[...new Set(terms)],weights:weights(n.title+' '+text)};
  cache.set(n,d);return d
 }
 function score(n,q){
  const d=doc(n),s=normalized(q.trim());
  if(d.title.includes(s))return 300;
  if(d.flat.includes(s))return 250;
  if(s.split(/\s+/).every(x=>d.flat.includes(x)))return 200;
  const words=tokens(s);if(!words.length||words.length>22)return 0;
  let rank=0;
  for(const w of words){
   if(d.title.includes(w))rank+=9;
   else if(d.flat.includes(w))rank+=7;
   else if(d.weights.has(keyFor(w)))rank+=4;
   else if(w.length>=4&&d.terms.some(t=>near(t,w)))rank+=1;
   else return 0
  }
  return rank
 }
 function related(n,items){
  const pool=items.filter(x=>!x.noMemory&&x.status==='active'),freq=new Map();
  for(const item of pool)for(const k of doc(item).weights.keys())freq.set(k,(freq.get(k)||0)+1);
  function vector(n){
   const map=new Map();let sum=0;
   for(const [k,v] of doc(n).weights){
    const t=(1+Math.log(v))*(1+Math.log((pool.length+1)/(1+(freq.get(k)||0))));
    map.set(k,t);sum+=t*t
   }
   return {map,length:Math.sqrt(sum)||1}
  }
  const a=vector(n);
  return pool.filter(x=>x.id!==n.id).map(x=>{
   const b=vector(x),common=[...a.map.keys()].filter(k=>b.map.has(k));
   const shared=common.sort((k,j)=>a.map.get(j)*b.map.get(j)-a.map.get(k)*b.map.get(k));
   const similarity=shared.reduce((s,k)=>s+a.map.get(k)*b.map.get(k),0)/(a.length*b.length);
   const link=n.links?.[x.id]||'';
   const why=normalized(plain(n))===normalized(plain(x))?'محتوى مكرّر':shared.slice(0,3).map(k=>k.startsWith('#')?groups[+k.slice(1)].split(' ')[0]:k).join(' · ');
   return {x,similarity,why,link}
  }).filter(r=>r.link==='pin'||(r.link!=='ignore'&&r.similarity>.042&&r.why)).sort((a,b)=>Number(b.link==='pin')-Number(a.link==='pin')||b.similarity-a.similarity).slice(0,5)
 }
 function extract(t){
  let mode=false;const out=[];
  for(let line of t.split(/\n+|[؛;]+/).map(x=>x.trim()).filter(Boolean)){
   const s=normalized(line);
   if(/^#{0,4}\s*(action items|next steps|tasks|المهام|بنود المتابعه|خطوات قادمه|الخطوات التاليه)[: ]*$/i.test(s)){mode=true;continue}
   if(/^#|[:：]$/.test(s))mode=false;
   if(/^(?:[-*]\s*)?\[[xX]\]|^☑/.test(line))continue;
   if(mode||/(^|\s)(لازم|هعمل|مطلوب|ابعت|ارسال|اراجع|احجز|تسليم|هراجع|هنعمل|يتابع|هنتابع|هجهز|اتصل|جهز|الخطوه الجايه|todo|send|review|schedule|follow up)(\s|[:：]|$)/i.test(s)||/^([-*]\s*)?(\[ \]|☐)/.test(line))
    out.push(line.replace(/^[-*•☐\s]+/,'').replace(/^\[ \]\s*/,'').trim())
  }
  return [...new Set(out.filter(Boolean))].slice(0,35)
 }
 function analyze(text){
  const lines=text.split(/[\n.!؟؛]+/).map(x=>x.trim()).filter(Boolean),freq=weights(text);
  const ranked=lines.map((x,i)=>{const keys=new Set(tokens(x).map(keyFor));return {x,i,r:[...keys].reduce((s,k)=>s+Math.log(1+freq.get(k)),0)/Math.sqrt(1+keys.size)}}).sort((a,b)=>b.r-a.r);
  const abstract=ranked.slice(0,Math.max(1,Math.min(4,Math.ceil(lines.length/3)))).sort((a,b)=>a.i-b.i).map(x=>x.x).join('\n');
  const cat=['فلوس','شخصي','دراسة','شغل','سفر','صحة ورياضة','صحة ورياضة','شغل','هوايات','تطوير ذاتي','أفكار'];
  const category=[...freq].filter(([k])=>k.startsWith('#')&&cat[+k.slice(1)]).sort((a,b)=>b[1]-a[1])[0];
  return {abstract,name:(ranked[0]?.x||'').split(/\s+/).slice(0,7).join(' '),category:category?cat[+category[0].slice(1)]:'',tasks:extract(text)}
 }
 function priority(text,n){
  const x=normalized(text);
  return (/ضروري|عاجل|النهارده|اليوم|urgent|today/.test(x)?15:0)+(/تسليم|ميعاد|موعد|بكره|غدا|deadline/.test(x)?5:0)+(n.pin?4:0)+(n.fav?2:0)+(n.goal==='plan'?3:0)+(n.due&&n.due<=dayKey(Date.now()+86400000)?18:0)
 }
 return {related,score,extract,priority,analyze,clear(){cache=new WeakMap()}}
})();
const dayKey=ts=>{const t=new Date(ts);return new Date(+t-t.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const timeline=(()=>{
 const name='nota.history.2';
 let stamp=0,editing='',low=false;
 const read=()=>{try{return JSON.parse(localStorage.getItem(name)||'[]')}catch{return []}};
 function put(n,force=false){
  if(!n||!meaningful(n)||n.status==='trash'||n.sample&&!force)return;
  if(!force&&editing===n.id&&Date.now()-stamp<60000)return;
  const data=read(),prior=data.find(x=>x.id===n.id);
  const body=JSON.stringify([n.title,n.body,n.tasks,n.list,n.goal||'',n.tag,n.color,n.art,n.due||'',n.achievedAt||0]);
  if(prior?.body===body)return;
  const next=[{id:n.id,body,stamp:Date.now()},...data],counts=new Map();let size=0;
  const kept=next.filter(x=>{const c=counts.get(x.id)||0;if(c>=18||size+x.body.length>480000)return false;size+=x.body.length;counts.set(x.id,c+1);return true});
  try{
   if(kept[0]!==next[0])throw Error();
   localStorage.setItem(name,JSON.stringify(kept));stamp=Date.now();editing=n.id;return true
  }catch{if(!low){toast('المساحة مش كفاية لإصدار جديد. صدّر ملاحظاتك.');low=true}return false}
 }
 function versions(n){return read().filter(x=>x.id===n.id).map(x=>{const [title,body,tasks,list,goal,tag,color,art,due,achievedAt]=JSON.parse(x.body);return {title,body,tasks,list,goal,tag,color,art,due,achievedAt:achievedAt||0,stamp:x.stamp}})}
 function forget(ids){const a=read(),b=a.filter(x=>!ids.includes(x.id));if(a.length!==b.length)localStorage.setItem(name,JSON.stringify(b))}
 return {versions,put,forget,read,start(){editing=''}}
})();
function quietMode(){
 const on=editor.classList.toggle('quiet');
 $('#leaveQuiet').hidden=$('#quietStyle').hidden=$('#quietClock').hidden=!on;
 const y=$('#writing').scrollTop;resizeEditor();
 $('#body').focus({preventScroll:true});$('#writing').scrollTop=y
}
function setDone(t,done){
 t.done=done;t.doneAt=done?Date.now():0;t.id=t.id||uid()
}
function mirrorTask(n,t){
 if(!t?.id)return;
 for(const item of db.notes){
  if(item.id===n.id||item.status==='trash')continue;
  const links=item.tasks.filter(x=>x.id===t.id&&x.done!==t.done);
  if(!links.length)continue;
  timeline.put(item,true);links.forEach(x=>{x.done=t.done;x.doneAt=t.doneAt;taskKit.roll(x)});item.updated=Date.now()
 }
 taskKit.roll(t)
}
function dropNotes(notes){
 const ids=notes.map(n=>n.id);db.excluded=[...new Set([...(db.excluded||[]),...ids])];
 timeline.forget(ids);engine.clear()
}
function calcAgenda(entries,start,end,rest,busy){
 let time=start;const slots=[],later=[];
 for(const task of entries){
  if(!task.chosen)continue;
  let from=time;
  for(const [a,b] of busy)if(from<b&&from+task.duration>a)from=b;
  if(from+task.duration>end){later.push(task);continue}
  slots.push({...task,from,to:from+task.duration});time=from+task.duration+rest
 }
 return {slots,later}
}

const taskKit=(()=>{
 const priorities=['عادية','عاجلة','عالية','متوسطة','منخفضة'];
 const periods={daily:'كل يوم',weekly:'كل أسبوع',monthly:'كل شهر',yearly:'كل سنة',work:'أيام العمل'};
 const validDate=d=>typeof d==='string'&&/^[1-9]\d{3}-\d\d-\d\d$/.test(d)&&Number.isFinite(+new Date(d+'T12:00:00'))&&dayKey(d+'T12:00:00')===d;
 const validTime=t=>typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
 function buy(v){
  if(!v||!Number.isInteger(v.store)||v.store<0||v.store>4||!Number.isInteger(v.qty)||v.qty<1||v.qty>9999||!Number.isFinite(v.price)||v.price<0||v.price>1e10)return;
  const b={store:v.store,qty:v.qty,price:v.price,url:''};
  try{
   const u=new URL(v.url),host=['amazon.eg','noon.com','jumia.com.eg','alibaba.com','ebay.com'][v.store];
   if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(u.hostname===host||u.hostname.endsWith('.'+host)))b.url=u.href
  }catch{}
  return b
 }
 function fields(t){
  const m={};if(buy(t.buy))m.buy=buy(t.buy);
  if(validDate(t.due)){
   m.due=t.due;
   if(validTime(t.at)){m.at=t.at;if(t.alert)m.alert=true}
   if(typeof t.repeat==='string'&&Object.hasOwn(periods,t.repeat)){
    m.repeat=t.repeat;
    if(Number.isInteger(t.anchor)&&t.anchor>0&&t.anchor<=31)m.anchor=t.anchor
   }
  }
  if(Number.isInteger(t.priority)&&t.priority>=1&&t.priority<=4)m.priority=t.priority;
  if(typeof t.detail==='string'&&t.detail.trim())m.detail=t.detail.slice(0,3000);
  if(Array.isArray(t.labels)&&t.labels.length)m.labels=[...new Set(t.labels.filter(s=>typeof s==='string'&&s.trim()).map(s=>s.trim().slice(0,32)))].slice(0,12);
  if(Array.isArray(t.steps)&&t.steps.length)m.steps=t.steps.filter(x=>typeof x?.text==='string'&&x.text.trim()).slice(0,100).map(x=>({text:x.text.slice(0,500),done:!!x.done}));
  if(Array.isArray(t.log)&&t.log.length)m.log=t.log.filter(x=>Number.isSafeInteger(x)&&x>0&&x<8640000000000000).slice(-100);
  return m
 }
 function nextDate(t){
  const d=new Date(t.due+'T12:00:00');
  if(t.repeat==='monthly'||t.repeat==='yearly'){
   const target=t.anchor||d.getDate();
   d.setDate(1);d.setMonth(d.getMonth()+(t.repeat==='yearly'?12:1));
   d.setDate(Math.min(target,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))
  }else{
   d.setDate(d.getDate()+(t.repeat==='weekly'?7:1));
   if(t.repeat==='work')while([5,6].includes(d.getDay()))d.setDate(d.getDate()+1)
  }
  return dayKey(d)
 }
 function roll(t){
  if(!t.done||!t.repeat||!validDate(t.due))return false;
  const next=nextDate(t);if(!validDate(next))return false;
  t.log=[...(t.log||[]),t.doneAt].slice(-100);
  t.anchor=t.anchor||+t.due.slice(-2);t.due=next;t.done=false;t.doneAt=0;
  t.steps?.forEach(x=>x.done=false);t.id=uid();return true
 }
 function parse(raw,now=Date.now()){
  const today=dayKey(now),tomorrow=new Date(today+'T12:00:00');tomorrow.setDate(tomorrow.getDate()+1);
  const labels=[],data={};
  const text=raw.trim().replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632))
   .replace(/(?:^|\s)(كل يوم|كل أسبوع|كل اسبوع|كل شهر|كل سنة|كل سنه|أيام العمل|يوميا|أسبوعيا|شهريا|daily|weekly|monthly)(?=\s|$)/ig,(_,v)=>{
    data.repeat=/يوم|daily/i.test(v)?'daily':/سبوع|weekly/i.test(v)?'weekly':/شهر|monthly/i.test(v)?'monthly':/العمل/.test(v)?'work':'yearly';return ' '
   }).split(/\s+/).filter(word=>{
    const s=normalized(word);
    if(['النهارده','النهاردا','اليوم','today'].includes(s))data.due=today;
    else if(['بكره','بكرا','غدا','tomorrow'].includes(s))data.due=dayKey(tomorrow);
    else if(validDate(s))data.due=s;
    else if(/^\d{1,2}:\d\d$/.test(s)&&validTime(s.padStart(5,'0')))data.at=s.padStart(5,'0');
    else if(/^p[1234]$/.test(s))data.priority=+s[1];
    else if(s==='عاجل'||s==='عاجله')data.priority=1;
    else if(word.startsWith('#')&&word.length>1)labels.push(word.slice(1));
    else return true;
    return false
   }).join(' ');
  if(!data.due&&(data.at||data.repeat))data.due=today;
  return {text,...fields({...data,labels,alert:!!data.at})}
 }
 function info(t){
  return [t.priority?priorities[t.priority]:'',t.due?new Date(t.due+'T12:00:00').toLocaleDateString('ar-EG',{day:'numeric',month:'short'}):'',t.at,t.repeat&&periods[t.repeat],t.steps?.length?arNum(t.steps.filter(x=>x.done).length)+' من '+arNum(t.steps.length)+' خطوات':'',...(t.labels||[]).map(l=>'#'+l)].filter(Boolean).join(' · ')
 }
 function rank(t,n){
  return engine.priority(t.text,{...n,due:t.due||n.due})+([0,80,40,20,-5][t.priority]||0)
 }
 return {buy,fields,parse,nextDate,roll,priorities,periods,info,rank}
})();
