// Superior Bridge · IMe and Hirxs · GPL-3.0
'use strict'
const assert = require('node:assert/strict')
require('../app/assets/ui-canvas.js')
const { layout, anchor, sample, adjust } = SBCanvas
const item = (id, p, opts) => ({id, type:'panel', parent:p, ...opts})
const doc = {kind:'json', width:640, height:360, items:[
 item('screen',null, {w:'100%', h:'100%'}),
 item('p','screen',{w:'50% - 10px',h:'25%',from:'bottom_right',to:'bottom_right',x:-8,y:-10}),
 item('q','p',{w:'25%x',h:'50%',x:4,y:'5%y',from:'left_middle',to:'top_right'}),
 item('r','p',{w:'50%y + 4px',h:20,from:'center',to:'center',x:'50%x'}),
 item('a','screen',{type:'stack_panel',w:'100%cm',h:'100%c',from:'top_left',to:'top_left'}),
 item('b','a',{w:100,h:20}),
 item('c','a',{w:90,h:40}),
 item('d','a',{w:50,h:50,visible:false})
]}
const initial=JSON.stringify(doc)
const shape=(b)=>[b.x,b.y,b.w,b.h]
const rects=layout(doc)
assert.deepEqual(shape(rects.get('p')),[322,260,310,90])
assert.deepEqual(shape(rects.get('r')),[477,295,14,20])
assert.deepEqual(shape(rects.get('a')),[0,0,100,60])
assert.deepEqual(shape(rects.get('c')),[5,20,90,40])
assert.deepEqual(shape(layout(doc,{width:360,height:640,safe:10}).get('p')),[182,465,160,155])
assert.deepEqual(anchor('left_middle'),[0,.5])
assert.deepEqual(anchor('bottom_middle'),[.5,1])
assert.equal(adjust('50% + 10px',5),'50% + 15px')
assert.equal(adjust('50% - 7px',7),'50%')
assert.equal(adjust('50%',-5),'50% - 5px')
assert.equal(adjust(2,.5),2.5)
assert.equal(JSON.stringify(doc),initial)
const animation={type:'alpha',from:0,to:1,duration:1,delay:.5,repeat:2,easing:'in_quad'}
assert.equal(sample(animation,0),0)
assert.equal(sample(animation,1),.25)
assert.equal(sample(animation,2.5),1)
const strip={type:'flip_book',fps:10,frameStep:12,frameCount:4,initialUV:[2,3],reversible:true}
assert.deepEqual(sample(strip,0.31),[38,3])
assert.deepEqual(sample(strip,0.42,{naturalHeight:64,naturalWidth:16}),[2,27])
assert.deepEqual(sample(strip,0.7),[2,3])
assert.deepEqual(sample({type:'offset',frames:[{duration:1,from:[1,1],to:[11,-1]},{duration:1,from:[11,-1],to:[31,3]}]},1.5),[21,1])
const cycle={kind:'json',items:[item('a','b'),item('b','a'),item('other','missing')]}
assert.equal(layout(cycle).size,3)
const form={kind:'form',items:[item('title',null,{type:'header'}),item('submit',null,{x:99,y:1,type:'button'})]}
const rows=layout(form)
assert.equal(rows.get('title').x,rows.get('submit').x)
assert.ok(rows.get('submit').y>rows.get('title').y)
console.log('Canvas geometry, responsive anchors, expression-preserving movement, form order, cycles and timeline passed')
