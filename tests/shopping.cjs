'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const calls=new Map(),fields=new Map(),handlers={};
let view='',csv='',saved=0,seq=0,editor={open:false},db={notes:[{id:'old',art:'bag',title:'مشتريات',status:'active',tasks:[{id:'one',text:'دفتر',done:false,buy:{qty:2,price:50,store:1,url:'https://example.test/item'}}]}]};
const localStorage={removed:[],removeItem(key){this.removed.push(key)}};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arNum=n=>Number(n).toLocaleString('ar-EG'),get=id=>db.notes.find(n=>n.id===id);
const timeline={put(){}},save=()=>saved++,render=()=>{},uid=()=>String(++seq),fresh=()=>({id:uid(),tasks:[],status:'active'}),setDone=(t,d)=>{t.done=d;t.doneAt=d?123:0},mirrorTask=()=>{},download=(n,s)=>csv=s;
const desk={
 frame(mode,html,back,title){view=html;fields.clear()},
 at(id){if(!fields.has(id))fields.set(id,{value:'',validity:{}});return fields.get(id)},
 button(fn,label){if(typeof fn==='function')calls.set(label,fn);return '<button>'+esc(label)+'</button>'},
 tip:s=>s,row:(...x)=>x.join(''),error:e=>assert.fail(e),on:(key,fn)=>handlers[key]=fn
};
const src=fs.readFileSync('dist/local.js','utf8'),start=src.indexOf(' function buy(v){'),end=src.indexOf(' function fields(t){',start);
const taskKit={buy:new Function(src.slice(start,end)+';return buy')()};
const ten=fs.readFileSync('dist/ten.js','utf8'),anchor=ten.indexOf('(()=>{\n const {frame,at,button,tip,row,error}=desk;');
assert(anchor>=0);eval(ten.slice(anchor));
function click(label){assert(view.includes(label),label);calls.get(label)()}
handlers.shop();assert(view.includes('١٠٠'));assert(view.includes('دفتر'));assert(!view.includes('example.test'));assert(!view.includes('المتجر'));
click('تم الشراء');assert(db.notes[0].tasks[0].done);assert(view.includes('اشتريتها'));assert(view.includes('إلغاء الشراء'));assert(saved);
click('إلغاء الشراء');assert(!db.notes[0].tasks[0].done);
click('منتج جديد');desk.at('sName').value='لبن';desk.at('sQty').value='3';desk.at('sPrice').value='20';click('حفظ المنتج');
assert.deepEqual(db.notes[0].tasks[1].buy,{qty:3,price:20});assert(view.includes('١٦٠'));
click('تنزيل قائمة المشتريات CSV');assert(csv.includes('"لبن","3","20","60","لا"'));assert(!csv.includes('المتجر'));assert(!csv.includes('https://'));assert.equal(localStorage.removed.length,2);
console.log('PASS personal shopping, legacy totals and statuses, manual mark/undo, add and export without external stores')
