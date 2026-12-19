'use strict';
// This worker receives ordinary active notes only and lives for one search.
const strokes={},stages={},labels=new Map();
const tag=id=>labels.get(id),isStage=id=>Object.hasOwn(stages,id);
const plain=n=>[n.title,n.body,...n.tasks.map(t=>t.text)].filter(Boolean).join('\n');
importScripts('./local.js');
self.onmessage=({data})=>{
 for(const item of data.tags)labels.set(item.id,item);
 for(const [id,label] of data.phases)stages[id]={label};
 const result=engine.related(data.focus,data.items);
 self.postMessage(result.map(({x,why,link})=>({id:x.id,why,link})))
};
