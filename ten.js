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
const markets=[
 ['Amazon','https://www.amazon.eg/','s?k='],
 ['نون','https://www.noon.com/egypt-ar/','search/?q='],
 ['جوميا','https://www.jumia.com.eg/ar/','catalog/?q='],
 ['Alibaba','https://www.alibaba.com/','trade/search?SearchText='],
 ['eBay','https://www.ebay.com/','sch/i.html?_nkw=']
];
(()=>{
 const {frame,at,button,tip,row,error,close}=desk;
 const key='nota.store.favorite';
 const pref=()=>{try{const n=Number(localStorage.getItem(key));return markets[n]?n:0}catch{return 0}};
 const choices=i=>markets.map(([name],j)=>`<option value="${j}" ${i===j?'selected':''}>${name}</option>`).join('');
 let profile='',sdk;
 function accounts(){
  frame('stores',`<p>افتح المتجر وسجّل دخولك عنده. نوتة بتفتكر المتجر المفضّل على الجهاز ده، ومش بتقرأ طلباتك أو كلمة السر.</p>
  ${markets.map(([name,url],i)=>`<div class="storeRow"><bdi>${name}</bdi>${button(()=>{try{localStorage.setItem(key,String(i));accounts()}catch{error('تعذّر حفظ الاختيار.')}},pref()===i?'المفضّل':'تفضيل',pref()===i?'check':'','a-link')}<a class="secondary" target="_blank" rel="noopener noreferrer" href="${url}">فتح المتجر</a></div>`).join('')}
  <details id="amazonSetup"><summary>تسجيل الدخول عبر Amazon</summary>
  <p>للتعريف بحسابك في الجلسة الحالية فقط. يحتاج معرّف تطبيق ويب من Login with Amazon مسجّل للنطاق ده. مفيش استيراد للطلبات.</p>
  ${profile?row('<bdi>'+esc(profile)+'</bdi>',button(()=>{profile='';window.amazon?.Login.logout();accounts()},'فصل الحساب')):`<label>معرّف التطبيق العام<input class="field" id="amClient" dir="ltr" placeholder="amzn1.application-oa2-client.…"></label>
   <button class="secondary" id="amStart">تجهيز الاتصال</button><small id="amStatus" role="status"></small>`}</details>
  ${button('shop','قائمة المشتريات','tasks','primary a-wide')}`,'links');
  if(profile)return;
  const start=at('amStart'),status=at('amStatus'),input=at('amClient');
  try{input.value=localStorage.getItem('nota.amazon.client')||''}catch{}
  start.onclick=async()=>{
   const id=input.value.trim();
   if(!/^amzn1\.application-oa2-client\.[a-zA-Z0-9_-]+$/.test(id))return error('المطلوب Client ID العام من Amazon. ماتكتبش كلمة السر.');
   start.disabled=true;status.textContent='جاري تجهيز تسجيل الدخول…';
   try{
    if(!sdk)sdk=new Promise((resolve,reject)=>{
     const script=document.createElement('script');script.src='https://api-cdn.amazon.com/sdk/login1.js';script.onload=resolve;script.onerror=reject;document.head.append(script)
    });
    await sdk;if(!start.isConnected)return;
    const login=window.amazon.Login;login.setClientId(id);login.setUseCookie(false);
    try{localStorage.setItem('nota.amazon.client',id)}catch{}
    input.disabled=true;start.textContent='تسجيل الدخول مع Amazon';status.textContent='هتراجع إذن الملف الشخصي عند Amazon.';
    start.onclick=()=>login.authorize({scope:'profile',popup:true},r=>{
     if(!start.isConnected)return;
     if(r.error||!r.access_token){status.textContent='الاتصال ما اكتملش. راجع إعدادات النطاق.';return}
     login.retrieveProfile(r.access_token,res=>{
      if(!start.isConnected)return;
      if(!res.profile?.Name){status.textContent='تعذّر تأكيد الحساب.';return}
      profile=res.profile.Name;accounts();at('amazonSetup').open=true
     })
    })
   }catch{sdk=null;status.textContent='تعذّر تحميل خدمة Amazon.'}finally{start.disabled=false}
  }
 }
 desk.on('stores',accounts);
 window.addEventListener('pagehide',()=>profile='');
 const isList=n=>n.status==='active'&&(n.art==='bag'||/مشتريات|تسوق|تسوّق/.test(n.title)||n.tasks.some(t=>t.buy));
 const money=x=>Number(x).toLocaleString('ar-EG',{maximumFractionDigits:2})+' ج.م';
 function shopping(){
  const from=editor.open?edit:null;
  const list=from?[from]:db.notes.filter(isList);
  const items=list.flatMap(n=>n.tasks.filter(t=>t.text.trim()).map(t=>({n,t})));
  const total=rows=>rows.reduce((v,{t})=>v+(t.buy?.qty||1)*(t.buy?.price||0),0);
  function persist(n,fn){
   if(from&&from!==edit||!from&&get(n.id)!==n)return error('القائمة اتغيّرت. افتحها من جديد.');
   if(from)snapshot();else timeline.put(n,true);
   fn();n.list=true;
   if(from){restoreFields();commit()}else{n.sample=false;n.updated=Date.now();save();render()}
   shopping()
  }
  const product=(n,t)=>{
   const b=t?.buy||{};
   frame('shop',`<label>اسم المنتج<input class="field" id="sName" value="${esc(t?.text||'')}" dir="auto"></label>
    <div class="d-pair"><label>الكمية<input class="field" type="number" min="1" id="sQty" value="${b.qty||1}"></label>
    <label>سعر الوحدة بالجنيه<input class="field" type="number" min="0" step="0.01" id="sPrice" placeholder="اختياري" value="${b.price||''}"></label></div>
    <label>المتجر<select class="field" id="sStore">${choices(b.store??pref())}</select></label>
    <label>رابط المنتج الاختياري<input class="field" dir="ltr" placeholder="https://" id="sLink" value="${esc(b.url)}"></label>
    <div class="d-row">${button(search,'ابحث في المتجر','search')}${button(submit,'حفظ المنتج','check','primary')}</div>
    <small>البحث بيفتح المتجر باسم المنتج فقط. الأسعار والكميات بتدخلها بنفسك. مفيش شراء تلقائي.</small>`,shopping,t?'تعديل المنتج':'منتج جديد');
   function search(){
    const [,base,path]=markets[+at('sStore').value],q=at('sName').value.trim();if(!q)return error('اكتب اسم المنتج.');
    window.open(base+path+encodeURIComponent(q),'_blank','noopener,noreferrer')
   }
   function submit(){
    const text=at('sName').value.trim(),qty=+at('sQty').value,price=+at('sPrice').value,store=+at('sStore').value,url=at('sLink').value.trim();
    if(!text||!Number.isInteger(qty)||qty<1||qty>9999||price<0||price>1e10||at('sPrice').validity.badInput)return error('راجع اسم المنتج والكمية والسعر.');
    const buy=taskKit.buy({qty,price,store,url});
    if(url&&!buy?.url)return error('استخدم رابط https من الموقع الرسمي للمتجر المختار.');
    if(!n){
     n={...fresh(),title:'قائمة المشتريات',art:'bag',color:'peach',list:true};db.notes.unshift(n)
    }
    persist(n,()=>{if(t)Object.assign(t,{text,buy});else n.tasks.push({id:uid(),text,done:false,buy})})
   }
  };
  frame('shop',`<div class="shopTop"><img src="./shop.webp" alt="" width="86" height="86"><div><strong>${money(total(items))}</strong><br>إجمالي القائمة · ${arNum(items.length)} منتج<br><small>المتبقي ${money(total(items.filter(x=>!x.t.done)))} حسب الأسعار المدخلة</small></div></div>
   ${row(button(()=>product(from||list.find(n=>!n.sample)),'منتج جديد','plus','primary'),button('stores','حسابات المتاجر','plug'))}
   ${items.map(({n,t})=>`<div class="storeRow">${button(()=>persist(n,()=>{setDone(t,!t.done);if(!from)mirrorTask(n,t)}),t.done?'اشتريت':'تم؟',t.done?'check':'tasks','a-link')}
   ${button(()=>product(n,t),t.text+' · '+(t.buy?markets[t.buy.store][0]+' · '+arNum(t.buy.qty)+' × '+money(t.buy.price):titleOf(n)),'','sProduct')}
   <a class="secondary" target="_blank" rel="noopener noreferrer" href="${esc(t.buy?.url||markets[t.buy?.store??pref()][1]+markets[t.buy?.store??pref()][2]+encodeURIComponent(t.text))}">${t.buy?.url?'المنتج':'بحث'}</a></div>`).join('')||tip('أضف منتج أو سمّي ملاحظة فيها مهام «قائمة المشتريات». هتظهر منتجاتها هنا.','tasks')}
   ${items.length?button(()=>download('NOTA-shopping.csv','\uFEFF'+['المنتج,المتجر,الكمية,سعر الوحدة,تم الشراء',...items.map(({t})=>[t.text,markets[t.buy?.store??pref()][0],t.buy?.qty||1,t.buy?.price||0,t.done?'نعم':'لا'].map(x=>'"'+String(x).replace(/^[\s]*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(','))].join('\r\n'),'text/csv'),'تنزيل قائمة المشتريات CSV','download','a-link a-wide'):''}`,'')
 }
 desk.on('shop',shopping)
})();

