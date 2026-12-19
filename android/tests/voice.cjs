'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const strokes={},uid=()=>Math.random().toString(36),plain=n=>n.title+'\n'+n.body,tag=()=>null,titleOf=n=>n.title,isStage=()=>false,desk={on(){}};
let spoken=[],cancelled=false;
const window={SpeechSynthesisUtterance:class{constructor(text){this.text=text}},speechSynthesis:{
 getVoices:()=>[{lang:'ar-EG',localService:false},{lang:'ar-SA',localService:true}],
 speak:u=>spoken.push(u),cancel(){cancelled=true}
}};
const mobile={stop(){cancelled=true},speak(text,lang,rate,remote,done){
 const voice=window.speechSynthesis.getVoices().find(v=>v.localService||remote);
 if(!voice)return done(false);
 spoken.push({text,voice,onend:()=>done(true)})
}};
const source=['local','voice','bridge'].map(n=>fs.readFileSync('dist/'+n+'.js','utf8')).join('\n');
eval(source+'\nverify(voiceKit,bridge)');
function verify(v,b){
 const n={title:'رحلة السفر',body:'اجتماع\n## خطتي',due:'2026-12-15',tasks:[{done:true,text:'حجز'},{done:false,text:'مراجعة الميزانية'}]};
 const ask=q=>v.answer(q,[n],n,n.due);
 assert.equal(ask('دور على السفر').results[0],n);
 assert.match(ask('إيه مواعيدي النهاردة؟').text,/رحلة السفر/);
 assert.match(ask('اقرأ الملاحظة').text,/خطتي/);
 assert.match(ask('قول لي مهامي').text,/الميزانية/);
 assert(!ask('مهامي').text.includes('حجز'));
 assert.deepEqual(ask('ضيف مهمة تجديد البطاقة').actions,['تجديد البطاقة']);
 assert.equal(ask('سجل ملاحظة هنخرج الجمعة').draft,'هنخرج الجمعة');
 const minutes=v.brief('اتفقنا على العرض الأحد، لازم نراجع الميزانية وهجهز الملف');
 assert.match(minutes.body,/قرارات/);assert.deepEqual(minutes.actions,['لازم نراجع الميزانية','هجهز الملف']);
 const reader=v.player(()=>{});reader.play('صوت '.repeat(90),'ar-EG',1);
 assert.equal(spoken.length,1);assert(spoken[0].voice.localService);spoken[0].onend();assert.equal(spoken.length,2);
 reader.stop();spoken[1].onend();assert(cancelled);assert.equal(spoken.length,2);
 window.speechSynthesis.getVoices=()=>[{lang:'ar-EG',localService:false}];
 reader.play('خاص','ar-EG',1);assert.equal(spoken.length,2);
 reader.play('مسموح','ar-EG',1,true);assert.equal(spoken.length,3);
 const restored=b.parse(b.markdown(n),'test');
 assert.equal(restored.title,n.title);assert.equal(restored.body,n.body);assert.deepEqual(restored.tasks.map(({done,text})=>({done,text})),n.tasks);
 console.log('PASS local Arabic voice intents, meeting extraction, speech queue cancellation, voice privacy, Markdown round trip.')
}
