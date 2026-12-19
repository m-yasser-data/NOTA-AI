'use strict';
(()=>{
 const pop=document.createElement('dialog');
 pop.id='choices';pop.setAttribute('aria-label','الاختيارات');document.body.append(pop);
 let target=null;
 function open(sel){
  if(sel.disabled||sel.multiple||sel.size>1||pop.open)return;
  target=sel;
  const label=sel.getAttribute('aria-label')||sel.labels?.[0]?.firstChild?.textContent?.trim()||'اختار من القائمة';
  pop.innerHTML=`<header><strong>${esc(label.slice(0,75))}</strong><button aria-label="إغلاق الاختيارات" class="icon">${icon('x')}</button></header>
   ${sel.options.length>8?'<input type="search" class="field" aria-label="ابحث في الاختيارات" placeholder="اكتب للبحث…">':''}
   <div class="chRows">${Array.from(sel.options,(o,i)=>o.hidden?'':`<button type="button" aria-pressed="${sel.selectedIndex===i}" data-option="${i}" ${o.disabled?'disabled':''}><span dir="auto">${esc(o.label)}</span>${sel.selectedIndex===i?icon('check'):''}</button>`).join('')}</div><small hidden>مفيش نتيجة</small>`;
  const q=pop.querySelector('input');
  if(q)q.oninput=()=>{const buttons=[...pop.querySelectorAll('[data-option]')];for(const b of buttons)b.hidden=!normalized(b.textContent).includes(normalized(q.value));pop.querySelector('small').hidden=buttons.some(b=>!b.hidden)};
  pop.showModal();pop.querySelector('[aria-pressed=true]')?.focus()
 }
 pop.onclick=e=>{
  e.stopPropagation();const b=e.target.closest('button');
  if(!b&&e.target!==pop)return;
  const s=target;pop.close();s.focus({preventScroll:true});
  if(!b?.hasAttribute('data-option')||s.selectedIndex===+b.dataset.option)return;
  s.selectedIndex=+b.dataset.option;
  for(const type of ['input','change'])s.dispatchEvent(new Event(type,{bubbles:true}))
 };
 pop.onkeydown=e=>{
  e.stopPropagation();
  if(!['ArrowUp','ArrowDown'].includes(e.key))return;
  e.preventDefault();const opts=[...pop.querySelectorAll('[data-option]:not([hidden]):enabled')];
  opts[Math.max(0,Math.min(opts.length-1,opts.indexOf(document.activeElement)+(e.key==='ArrowUp'?-1:1)))]?.focus()
 };
 for(const type of ['mousedown','click','keydown'])document.addEventListener(type,e=>{
  const s=e.target;if(!(s instanceof HTMLSelectElement)||s.multiple||s.size>1||s.disabled)return;
  if(type==='keydown'&&!['ArrowDown','ArrowUp','Enter',' '].includes(e.key))return;
  if(type==='mousedown'&&e.button!==0)return;
  e.preventDefault();e.stopPropagation();if(type!=='mousedown')open(s)
 },true)
})();
(()=>{
 const {frame,at,button,tip,row,error}=desk;
 // Store preferences are obsolete. Existing note contents are preserved.
 try{localStorage.removeItem('nota.store.favorite');localStorage.removeItem('nota.amazon.client')}catch{}
 const isList=n=>n.status==='active'&&(n.art==='bag'||/مشتريات|تسوق|تسوّق/.test(n.title)||n.tasks.some(t=>t.buy));
 const money=x=>Number(x).toLocaleString('ar-EG',{maximumFractionDigits:2})+' ج.م';
 const stats=items=>{
  let spent=0,remaining=0,done=0;
  for(const {t} of items){
   const b=taskKit.buy(t.buy),amount=b?Math.round(b.qty*b.price*100)/100:0;
   if(t.done){spent+=amount;done++}else remaining+=amount;
  }
  return {spent,remaining,total:spent+remaining,done,pending:items.length-done};
 };
 const csv=items=>'\uFEFF'+['المنتج,الكمية,سعر الوحدة,الإجمالي,تم الشراء',...items.map(({t})=>{
  const b=taskKit.buy(t.buy),qty=b?.qty??1,price=b?.price??0;
  return [t.text,qty,price,Math.round(qty*price*100)/100,t.done?'نعم':'لا'].map(x=>'"'+String(x).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')
 })].join('\r\n');
 function shopping(){
  const from=editor.open?edit:null;
  const list=from?[from]:db.notes.filter(isList);
  const items=list.flatMap(n=>n.tasks.filter(t=>t.text.trim()).map(t=>({n,t})));
  const s=stats(items);
  function persist(n,fn){
   if(from&&from!==edit||!from&&get(n.id)!==n)return error('القائمة اتغيّرت. افتحها من جديد.');
   if(from)snapshot();else timeline.put(n,true);
   fn();n.list=true;
   if(from){restoreFields();commit()}else{n.sample=false;n.updated=Date.now();save();render()}
   shopping()
  }
  function product(n,t){
   const b=taskKit.buy(t?.buy)||{};
   frame('shop',`<label>اسم المنتج<input class="field" id="sName" value="${esc(t?.text||'')}" dir="auto" maxlength="250" placeholder="مثلاً لبن"></label>
    <div class="d-pair"><label>الكمية<input class="field" type="number" min="1" max="9999" id="sQty" value="${b.qty||1}"></label>
    <label>سعر الوحدة بالجنيه<input class="field" type="number" min="0" max="10000000000" step="0.01" id="sPrice" placeholder="اختياري" value="${b.price??''}"></label></div>
    <div class="shopLine"><span>إجمالي المنتج</span><strong id="sSubtotal">${money((b.qty||1)*(b.price||0))}</strong></div>
    ${button(submit,'حفظ المنتج','check','primary a-wide')}
    <small>سجّل السعر بنفسك، وبعد ما تشتري المنتج علّم عليه من القائمة.</small>`,shopping,t?'تعديل المنتج':'منتج جديد');
   const update=()=>{
    const q=+at('sQty').value,p=+at('sPrice').value;
    at('sSubtotal').textContent=Number.isInteger(q)&&q>0&&Number.isFinite(p)&&p>=0?money(q*p):'—'
   };
   at('sQty').oninput=at('sPrice').oninput=update;
   function submit(){
    const text=at('sName').value.trim(),qty=+at('sQty').value,price=+at('sPrice').value;
    const buy=taskKit.buy({qty,price});
    if(!text||!buy||at('sPrice').validity.badInput||at('sPrice').validity.stepMismatch)return error('راجع اسم المنتج والكمية والسعر.');
    if(!n){
     n={...fresh(),title:'قائمة المشتريات',art:'bag',color:'peach',list:true};db.notes.unshift(n)
    }
    persist(n,()=>{if(t)Object.assign(t,{text,buy});else n.tasks.push({id:uid(),text,done:false,buy})})
   }
  }
  function section(done,title,empty){
   const rows=items.filter(({t})=>!!t.done===done);
   return `<div class="shopSection"><h3>${title} <span>${arNum(rows.length)}</span></h3>
   ${rows.map(({n,t})=>{
    const b=taskKit.buy(t.buy),price=b?.price??0,qty=b?.qty??1;
    return `<div class="shopRow ${done?'bought':''}">
    ${button(()=>persist(n,()=>{setDone(t,!t.done);if(!from)mirrorTask(n,t)}),done?'إلغاء الشراء':'تم الشراء',done?'check':'tasks',done?'secondary shopTick':'a-link shopTick','aria-pressed="'+done+'"')}
    ${button(()=>product(n,t),t.text+(b?' · '+arNum(qty)+' × '+money(price):''),'','sProduct')}
    </div>`
   }).join('')||'<p class="d-muted">'+esc(empty)+'</p>'}</div>`
  }
  frame('shop',`<div class="shopTop"><img src="./shop.webp" alt="" width="72" height="72"><div><strong>${money(s.total)}</strong><br>إجمالي القائمة · ${arNum(items.length)} منتج<br><small>${arNum(s.done)} من ${arNum(items.length)} تم شراؤها</small></div></div>
   <div class="shopProgress" aria-label="المنتجات التي تم شراؤها"><span style="width:${items.length?s.done/items.length*100:0}%"></span></div>
   <div class="shopSummary"><div><small>تم الشراء</small><strong>${money(s.spent)}</strong></div><div><small>المتبقي</small><strong>${money(s.remaining)}</strong></div></div>
   <small class="d-muted">الحساب حسب الأسعار اللي سجلتها. الشراء وتأكيده بإيدك، من غير أي متجر أو حساب خارجي.</small>
   ${button(()=>product(from||list.find(n=>!n.sample)),'منتج جديد','plus','primary a-wide')}
   ${section(false,'لسه هشتري','مفيش منتجات منتظرة.')}${section(true,'اشتريتها','المنتجات اللي تأكد شراءها هتظهر هنا.')}
   ${items.length?button(()=>download('NOTA-shopping.csv',csv(items),'text/csv'),'تنزيل قائمة المشتريات CSV','download','a-link a-wide'):''}`,'')
 }
 desk.on('shop',shopping)
})();
