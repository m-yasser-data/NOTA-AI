'use strict';
window.addEventListener('message',async e=>{
 if(e.source!==parent||!e.data?.image)return;
 let worker;
 try{
  worker=await Tesseract.createWorker(['ara','eng'],1,{cacheMethod:'none',workerPath:'https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/worker.min.js',workerBlobURL:true});
  const {data}=await worker.recognize(e.data.image);
  parent.postMessage({result:data.text},'*')
 }catch{parent.postMessage('error','*')}finally{worker?.terminate()}
},{once:true});
parent.postMessage(window.Tesseract?'ready':'error','*');
