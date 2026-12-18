'use strict';
desk.on('draw',()=>drawPad());
function drawPad(photo=null){
 const {at,button,frame,close,error}=desk;
 const original=edit;
 let color='#262437',eraser=false,pen=null,strokes=[],redo=[],image=null,saving=false;
 const palette=[['#262437','أسود'],['#6844de','بنفسجي'],['#117993','بترولي'],['#d63354','أحمر'],['#ffbf25','أصفر'],['#238450','أخضر']];
 function paint(){
  if(!surface.isConnected)return;
  ctx.fillStyle='#fffef9';ctx.fillRect(0,0,960,720);
  if(image){
   const ratio=Math.min(960/image.naturalWidth,720/image.naturalHeight),w=image.naturalWidth*ratio,h=image.naturalHeight*ratio;
   ctx.drawImage(image,(960-w)/2,(720-h)/2,w,h)
  }else if(at('paper').value==='dots'){
   ctx.fillStyle='#c2bfd1';
   for(let x=24;x<960;x+=24)for(let y=24;y<720;y+=24)ctx.fillRect(x,y,3,3)
  }else if(at('paper').value==='lines'){
   ctx.fillStyle='#dadce8';for(let y=52;y<720;y+=52)ctx.fillRect(0,y,960,2)
  }
  ink.clearRect(0,0,960,720);
  for(const s of strokes){
   ink.lineWidth=s.size;ink.strokeStyle=s.color;ink.globalCompositeOperation=s.erase?'destination-out':'source-over';
   ink.beginPath();const [first,...rest]=s.points;ink.moveTo(...first);ink.lineTo(first[0]+.01,first[1]);for(const p of rest)ink.lineTo(...p);ink.stroke()
  }
  ctx.drawImage(layer,0,0);at('padUndo').disabled=!strokes.length;at('padRedo').disabled=!redo.length
 }
 frame('draw',`<div class="qTools">${palette.map(([c,name])=>`<button type="button" aria-pressed="${color===c}" style="--c:${c}" data-color="${c}" aria-label="${name}"></button>`).join('')}
 <button id="rubber" class="secondary" aria-pressed="false">ممحاة</button></div>
 <div class="qRow"><label>سُمك الخط <input type="range" id="brush" min="2" max="30" value="6"></label>
 <div id="paper" role="group" aria-label="خلفية الرسم" ${photo?'hidden':''}><button data-bg="plain" aria-pressed="true">سادة</button><button data-bg="dots" aria-pressed="false">نقط</button><button data-bg="lines" aria-pressed="false">مسطّرة</button></div></div>
 <canvas width="960" height="720" aria-label="ارسم بإصبعك أو بالقلم" id="pad"></canvas>
 <div class="qRow"><button class="icon" aria-label="تراجع عن خط" id="padUndo">${icon('undo')}</button><button class="icon" aria-label="إعادة خط" id="padRedo">${icon('redo')}</button>
 ${button(savePicture,original?'إضافة للملاحظة':'حفظ كملاحظة','check','primary','id="padSave"')}</div>
 <small>${photo?'هنحفظ نسخة جديدة ونسيب الصورة الأصلية زي ما هي. ':''}الرسمة بتتحفظ كصورة في مرفقات الملاحظة على الجهاز ده بس.</small>`,original?'media':'');
 const surface=at('pad'),ctx=surface.getContext('2d'),layer=document.createElement('canvas');
 layer.width=960;layer.height=720;const ink=layer.getContext('2d');ink.lineJoin=ink.lineCap='round';
 const point=e=>{const r=surface.getBoundingClientRect();return [(e.clientX-r.left)*960/r.width,(e.clientY-r.top)*720/r.height]};
 surface.onpointerdown=e=>{
  if(pen!==null||saving||e.button!==0)return;
  e.preventDefault();pen=e.pointerId;surface.setPointerCapture(pen);
  strokes.push({points:[point(e)],color,erase:eraser,size:+at('brush').value*(eraser?3:1)});redo=[];paint()
 };
 surface.onpointermove=e=>{
  if(pen!==e.pointerId)return;
  strokes.at(-1).points.push(point(e));if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;paint()})}
 };
 let queued=false;
 surface.onpointerup=surface.onlostpointercapture=surface.onpointercancel=e=>{if(e.pointerId===pen){pen=null;paint()}};
 at('padUndo').onclick=()=>{if(strokes.length&&pen===null){redo.push(strokes.pop());paint()}};
 at('padRedo').onclick=()=>{if(redo.length&&pen===null){strokes.push(redo.pop());paint()}};
 at('paper').onclick=e=>{const bg=e.target.dataset.bg;if(!bg)return;at('paper').value=bg;for(const b of at('paper').children)b.setAttribute('aria-pressed',b===e.target);paint()};
 function controls(){
  desk.pane.querySelectorAll('[data-color]').forEach(b=>b.setAttribute('aria-pressed',!eraser&&b.dataset.color===color));
  at('rubber').setAttribute('aria-pressed',eraser)
 }
 desk.pane.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>{color=b.dataset.color;eraser=false;controls()});
 at('rubber').onclick=()=>{eraser=!eraser;controls()};
 paint();
 if(photo){
  const pic=new Image(),url=URL.createObjectURL(photo);at('padSave').disabled=true;
  pic.onload=()=>{URL.revokeObjectURL(url);if(surface.isConnected){image=pic;at('padSave').disabled=false;paint()}};
  pic.onerror=()=>{URL.revokeObjectURL(url);if(surface.isConnected)error('تعذّر فتح الصورة.')};pic.src=url
 }
 async function savePicture(){
  if(saving)return;
  if(!strokes.some(s=>!s.erase))return error('ارسم حاجة الأول.');
  saving=true;at('padSave').disabled=true;
  try{
   paint();const blob=await new Promise(r=>surface.toBlob(r,'image/png'));if(!blob)throw Error();
   const id=uid(),name='رسمة '+new Date().toLocaleDateString('ar-EG')+'.png';
   await mediaDB('put',id,blob);
   if(!surface.isConnected||edit!==original){await mediaDB('delete',id);return}
   close();if(!original){navigate('all');openEditor()}
   if(!meaningful(edit))edit.title='رسمة جديدة';
   edit.files=[...(edit.files||[]),{id,name}];historyStack=[];forward=[];restoreFields();commit();
   if(!failed)desk.show('media',edit)
  }catch{if(surface.isConnected){error('تعذّر حفظ الرسمة. راجع مساحة الجهاز.');saving=false;at('padSave').disabled=false}}
 }
}
desk.on('map',()=>{
 const {frame,at,button,close}=desk;
 function view(id){
  const pool=db.notes.filter(n=>n.status==='active').sort((a,b)=>b.updated-a.updated);
  const connections=n=>pool.filter(x=>x.id!==n.id&&(x.parentId===n.id||n.parentId===x.id||n.refs?.includes(x.id)||x.refs?.includes(n.id)));
  const focus=pool.find(x=>x.id===id)||pool.find(n=>n.refs?.length||n.parentId)||pool[0];
  const open=n=>{if(get(n.id)?.status!=='active')return view();close();if(editor.open)finish();openEditor(n.id)};
  if(!focus)return frame('map','<p>ابدأ بملاحظة، وبعدها استخدم «ربط ملاحظة» أو اعمل صفحة فرعية.</p>'+button(()=>{close();openEditor()},'ملاحظة جديدة','plus','primary'),'');
  const items=connections(focus),visible=items.slice(0,6);
  function type(x){
   return focus.parentId===x.id?'صفحة رئيسية':x.parentId===focus.id?'صفحة فرعية':focus.refs?.includes(x.id)&&x.refs?.includes(focus.id)?'رابط متبادل':focus.refs?.includes(x.id)?'مرتبطة بيها':'بتشير ليها'
  }
  const points=visible.map((n,i)=>{
   const angle=(i/visible.length)*Math.PI*2-Math.PI/2;
   return {n,x:50+33*Math.cos(angle),y:50+36*Math.sin(angle)}
  });
  frame('map',`<select class="field" aria-label="مركز الخريطة" id="focusMap">${pool.map(n=>`<option value="${esc(n.id)}" ${n===focus?'selected':''}>${esc(titleOf(n).slice(0,55))}</option>`).join('')}</select>`+
   (items.length?`<div class="qMap"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${points.map(p=>`<line x1="50" y1="50" x2="${p.x}" y2="${p.y}" />`).join('')}</svg>
   ${button(()=>open(focus),titleOf(focus),'','qNode center')}
   ${points.map(p=>button(()=>view(p.n.id),titleOf(p.n),'','qNode',`style="left:${p.x}%;top:${p.y}%"`)).join('')}</div>
   <small>اضغط على أي فرع عشان يبقى في المركز. اضغط على المركز لفتح الملاحظة.</small>`:'<p>الملاحظة دي لسه من غير روابط. افتحها واضغط «ربط ملاحظة» أو أنشئ صفحة فرعية.</p>')+
   button(()=>open(focus),'فتح الملاحظة','note','secondary a-wide')+
   items.map(n=>desk.tile(()=>view(n.id),titleOf(n).slice(0,78),type(n),'relation','mint')).join(''),'');
  at('focusMap').onchange=e=>view(e.target.value)
 }
 view(desk.source?.id)
});

