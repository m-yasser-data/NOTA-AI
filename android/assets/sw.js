const CACHE='nota-shell-v16';
const shell=['./','./index.html','./style.css','./home.css','./nota-cover.webp','./nota-paper.webp','./art.js','./app.js','./mobile.js','./work.css','./work.js','./pages.css','./pages.js','./ten.js','./ten.css','./lab.css','./lab.js','./relay.js','./shop.webp','./tasks.js','./tasks.css','./studio.js','./voice.js','./bridge.js','./voice.css','./goals.js','./services.js','./desk.js','./vent.js','./collections.js','./collections.css','./safe.js','./planner.js','./files.js','./privacy.js','./privacy.html','./media.js','./local.js','./memory-worker.js','./desk.css','./goals.css','./assistant.css','./assistant.js','./noto-arabic.woff2','./nota.svg','./nota-favicon.svg','./nota-180.png','./nota-192.png','./nota-512.png','./manifest.webmanifest'];
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await Promise.all(shell.map(async asset=>{
   const response=await fetch(asset,{cache:'reload'});
   if(!response.ok||response.redirected||(!['./','./index.html','./privacy.html'].includes(asset)&&response.headers.get('content-type')?.includes('text/html')))throw Error('Cannot cache asset');
   await cache.put(asset,response)
  }));
  await self.skipWaiting()
 })())
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('nota-shell-')&&key!==CACHE)await caches.delete(key);
 await self.clients.claim()
})()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(event.request.method!=='GET'||url.origin!==self.location.origin||!shell.some(x=>new URL(x,self.registration.scope).pathname===url.pathname))return;
 event.respondWith((async()=>{
  try{
   const response=await fetch(event.request);
   if(response.ok||response.redirected||response.status<500)return response;
   return await caches.match(event.request,{ignoreSearch:true})||response;
  }catch{
   return await caches.match(event.request,{ignoreSearch:true})||Response.error()
  }
 })())
});
