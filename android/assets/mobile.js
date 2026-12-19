'use strict';
const mobile=(()=>{
 let port,blob,heard,spoken,counter=0;
 function post(type,text='',extra={}){
  if(!port){toast('استنى لحظة وجرب تاني.');return false}
  port.postMessage(JSON.stringify({type,text,...extra}));return true
 }
 window.addEventListener('message',e=>{
  if(port||e.data!=='nota-mobile'||!e.ports[0]||e.source)return;
  port=e.ports[0];
  port.onmessage=async event=>{
   const {type,text}=JSON.parse(event.data);
   if(type==='heard'){const fn=heard;heard=null;fn?.(text)}
   if((type==='failed'||type==='done')&&text===spoken?.id){const fn=spoken.done;spoken=null;fn(type==='done')}
   if(type==='clear')blob=null;
   if(type==='next'&&blob){
    const index=Number(text),start=index*65536;
    if(start>=blob.size)return post('end');
    try{
     const bytes=new Uint8Array(await blob.slice(start,start+65536).arrayBuffer());
     let s='';for(let n=0;n<bytes.length;n+=4096)s+=String.fromCharCode(...bytes.subarray(n,n+4096));
     post('data',btoa(s),{index})
    }catch{post('cancel');toast('تعذّر قراءة الملف.')}
   }
  }
 });
 navigator.share=async({text,title})=>{if(!post('share',[title,text].filter(Boolean).join('\n')))throw Error()};
 window.open=url=>{post('link',String(url));return null};
 document.addEventListener('click',e=>{
  const a=e.target.closest('a[href]');if(a&&/^(https:|mailto:)/.test(a.href)){e.preventDefault();post('link',a.href)}
 },true);
 window.notaBack=()=>{
  if(!popup.hidden){closePopup();return true}
  const d=document.activeElement?.closest('dialog[open]')||document.querySelector('dialog[open]');
  if(d){if(d.dispatchEvent(new Event('cancel',{cancelable:true})))d.close();return true}
  if(document.body.classList.contains('drawer')){drawer();return true}
  if(query.value){query.value='';render();return true}return false
 };
 return {
  download(name,data,mime){
   if(blob)return toast('في ملف بيتحفظ دلوقتي.');
   blob=new Blob([data],{type:mime});if(!post('begin',name))blob=null
  },
  listen(lang,fn){heard=fn;post('listen',lang)},
  speak(text,lang,rate,remote,done){
   const id=String(++counter);spoken={id,done};if(!post('speak',text,{id,lang,rate,remote}))done(false)
  },
  stop(){spoken=null;post('stop')}
 }
})();
