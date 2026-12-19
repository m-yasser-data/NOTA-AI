'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const desk={on(){}},editor={addEventListener(){}};
const dayKey=ts=>{const t=new Date(ts);return new Date(+t-t.getTimezoneOffset()*60000).toISOString().slice(0,10)};
eval(fs.readFileSync('dist/pages.js','utf8')+'\ntest(pages)');
function test({monthGrid,path,headings}){
 const leap=monthGrid('2024-02-14');
 assert.equal(leap.filter(Boolean).length,29);
 assert.equal(leap.at(-1),'2024-02-29');
 assert.equal(monthGrid('2026-08-01')[0],'2026-08-01');
 assert.equal(monthGrid('2026-12-16').at(-1),'2026-12-31');
 const a={id:'a'},b={id:'b',parentId:'a'},c={id:'c',parentId:'b'};
 const map=new Map([a,b,c].map(n=>[n.id,n]));
 assert.deepEqual(path(c,map),[a,b]);a.parentId='c';assert.equal(path(c,map),null);
 map.delete('b');assert.deepEqual(path(c,map),[]);
 const body='📝 ملاحظة\n# مشروع\nنص # عادي\n## مواعيد\n### السفر\n#    \n#### تجاهل';
 const h=headings(body);
 assert.deepEqual(h.map(x=>x.level),[1,2,3]);
 assert.equal(body.slice(h[1].start,h[1].end),'## مواعيد');
 assert.equal(h[2].title,'السفر');
 console.log('PASS Saturday-first month grid, leap year, nested pages, cycle handling and RTL heading offsets.')
}
