// UI Designer document invariants. No browser or game required.
const assert=require('node:assert/strict')
require('../app/assets/ui-model.js')
const M=SBUIModel
const doc={version:1,id:'example',name:'Example',path:'RP/ui/example.json',kind:'json',
 items:[{id:'a',type:'panel',x:8,y:9},{id:'b',parent:'a',type:'label',x:0,y:1},{id:'c',parent:'a',type:'image',x:10,y:10}]}
const h=M.history(doc)
assert.throws(()=>h.change(d=>M.move(d,['a'],'a')),/circular/)
assert.throws(()=>M.check({...doc,items:[...doc.items,doc.items[0]]}))
assert.throws(()=>M.check({...doc,items:[{id:'a',type:'label',parent:'b'},{id:'b',type:'panel',parent:'a'}]}))
assert.throws(()=>M.check({...doc,foo:JSON.parse('{"__proto__":{}}')}))
const clip=M.snippet(doc,['a','b'])
h.change(d=>M.paste(d,clip))
assert.equal(h.doc.items.length,6)
assert.equal(h.doc.items[4].parent,h.doc.items[3].id)
h.undo();assert.deepEqual(h.doc,doc)
h.redo();assert.equal(h.doc.items.length,6)
h.undo();h.change(d=>M.group(d,['b','c'],id=>({x:id==='b'?10:24,y:10,w:12,h:8})))
assert.equal(h.doc.items[1].w,26)
assert.equal(h.doc.items[3].parent,'group')
for(let i=0;i<200;i++)h.change(d=>d.items[0].x=i)
for(let i=0;i<200;i++)h.undo()
assert.equal(h.doc.items[0].x,151)
console.log('UI Designer geometry, clipboard, history, and malformed input checks passed')
