'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const code=fs.readFileSync('dist/services.js','utf8');
function create(native){
 const calls=[],storage=new Map(),elements=new Map();
 const el=()=>({dataset:{},innerHTML:'',hidden:true,checked:false,disabled:false,focus(){},scrollIntoView(){}});
 const item=id=>{if(!elements.has(id))elements.set(id,el());return elements.get(id)};
 let chosen=[],client,revoked,locked=0,loaded=0,markup='';
 const dlg={open:false,showModal(){this.open=true},close(){this.open=false},replaceChildren(){markup=''},set innerHTML(v){markup=v;elements.clear()},get innerHTML(){return markup},querySelector(q){return q==='[data-scope]:checked'&&!chosen.length?null:item(q)},querySelectorAll(q){return q.includes('data-scope')?chosen.map(id=>({dataset:{scope:id}})):[]}};
 const context={
  $:q=>q==='#services'?dlg:item(q),icon:()=>'',esc:s=>String(s??''),hide(){},drawer(){},closePopup(){},snack:{},editor:{open:false},
  location:{origin:native?'https://appassets.androidplatform.net':'https://nota.test'},navigator:{},
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},
  window:{addEventListener(){}},document:{head:{append(){loaded++}}},notaAssistant:{lock(){locked++}},
  URL,URLSearchParams,AbortController,Date,setTimeout,clearTimeout,toast(){},
  fetch:async (url,opts)=>{calls.push({url,opts});return {ok:true,json:async()=>({email:'person@example.test',sub:'test-account'})}},
  db:{notes:[]},arNum:n=>n,when:()=>'',failed:false,
  google:{accounts:{oauth2:{initTokenClient:config=>{client=config;return {requestAccessToken(){}}},revoke:(token,cb)=>{revoked=token;cb({successful:true})}}}}
 };
 context.window.google=context.google;
 storage.set('nota.google.webClient',['12345','unit-test'].join('-')+'.apps.'+'googleusercontent.com');
 const service=vm.runInNewContext(code.replace('return {open,connected:','return {googleCall,connect,upload,doSync,open,connected:')+';notaServices',context);
 const click=id=>dlg.onclick({stopPropagation(){},target:{closest:()=>({dataset:{s:id}})}});
 return {service,dlg,choose:arr=>{chosen=arr},click,item,calls,storage,get client(){return client},get revoked(){return revoked},get locked(){return locked},get loaded(){return loaded}};
}
(async()=>{
 const web=create(false),drive='https://www.googleapis.com/auth/drive.file',calendar='https://www.googleapis.com/auth/calendar.events.owned';
 web.service.open('google');web.click('connect');
 assert.equal(web.loaded,0);web.click('loadLogin');assert.equal(web.locked,0);
 web.choose(['drive']);web.click('loadLogin');await Promise.resolve();assert.equal(web.locked,1);web.click('signin');
 assert.deepEqual(web.client.scope.split(' '),['openid','email',drive]);assert.equal(web.client.include_granted_scopes,false);
 const token='unit'+'-bearer';
 await web.client.callback({access_token:token,scope:['openid','email',drive,calendar].join(' '),expires_in:600});
 assert(web.service.connected());assert(web.dlg.innerHTML.includes('person@example.test'));assert(!web.dlg.innerHTML.includes('إدارة أحداث التقويمات اللي تملكها'));
 assert.equal(web.calls[0].url,'https://openidconnect.googleapis.com/v1/userinfo');assert.equal(web.calls[0].opts.credentials,'omit');assert.equal(web.calls[0].opts.redirect,'error');
 await assert.rejects(web.service.googleCall('https://www.googleapis.com.example.test/x',token),/غير مسموح/);
 await assert.rejects(web.service.googleCall('http://www.googleapis.com/x',token),/غير مسموح/);
 assert(![...web.storage.values()].includes(token));web.click('drive');
 assert(web.dlg.innerHTML.includes('svShareConsent'));const count=web.calls.length;web.service.upload();assert.equal(web.calls.length,count);web.click('sync');await web.service.doSync();assert.equal(web.calls.length,count);
 web.click('home');web.click('logout');assert.equal(web.revoked,token);assert(!web.service.connected());
 const mobile=create(true);mobile.service.open('google');mobile.click('connect');assert(mobile.dlg.innerHTML.includes('متصفح مدمج'));mobile.click('signin');assert.equal(mobile.client,undefined);assert.equal(mobile.loaded,0);
 const links=fs.readFileSync('dist/connect.js','utf8');assert(!links.includes('t.me/share/url'));assert(links.includes('web.telegram.org'));
 const page=fs.readFileSync('dist/privacy.html','utf8');assert(page.includes('غير مشفّر'));assert(page.includes('myaccount.google.com/connections'));
 console.log('PASS selected scopes, explicit upload/sync consent, official token revocation, destination allowlist, Android OAuth disabled, privacy policy and manual Telegram');
})().catch(e=>{console.error(e);process.exit(1)});
