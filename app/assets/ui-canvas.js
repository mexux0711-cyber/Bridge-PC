// Superior Bridge · IMe and Hirxs · GPL-3.0
// Interactive document geometry. Runtime-only game state is provided by the host.
(() => {
 'use strict'
 const clamp = (n,min,max) => Math.max(min, Math.min(max,n))
 const number = (n,fallback=0) => Number.isFinite(+n) ? +n : fallback
 const round = n => Math.round(n*1000)/1000
 const limit = n => clamp(number(n),-1e6,1e6)
 const same = (a,b) => a.length===b.length && a.every((v,i)=>v===b[i])
 const point = (x,y) => ({x,y})
 const middle = (a,b) => point((a.x+b.x)/2,(a.y+b.y)/2)
 const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y)
 const dims = ({x,y,w,h}) => ({x,y,w,h})
 const shifted = (box,x,y) => ({...box,x:box.x+x,y:box.y+y})
 const bounds = boxes => {
  let x=Infinity,y=Infinity,r=-Infinity,b=-Infinity
  for (const box of boxes) {
   x=Math.min(x,box.x); y=Math.min(y,box.y)
   r=Math.max(r,box.x+box.w); b=Math.max(b,box.y+box.h)
  }
  return {x,y,w:r-x,h:b-y}
 }
 function anchor(name='center') {
  const a=String(name)
  return [a.includes('left')?0:a.includes('right')?1:.5,a.includes('top')?0:a.includes('bottom')?1:.5]
 }
 function pivot(box,name) {
  const [u,v]=anchor(name)
  return point(box.x+box.w*u,box.y+box.h*v)
 }
 const token=/([+-]?)\s*((?:\d+\.?\d*|\.\d+))(px|%cm|%c|%x|%y|%)?/gy
 // Resolve simple dimensional sums only. Imported variables, binding conditions
 // and unknown expressions never reach eval or become editable coordinates.
 function length(value,basis,ref,fallback=0) {
  if (value===undefined || value===null || value==='') return fallback
  if (typeof value==='number') return limit(value)
  if (typeof value!=='string' || value.length>192) return fallback
  if (value==='fill' || value==='default') return basis
  const s=value.trim()
  let total=0, pos=0
  while (pos<s.length) {
   while (s[pos]===' ') pos++
   token.lastIndex=pos
   const m=token.exec(s)
   if (!m || (pos && !m[1])) return fallback
   const part=+m[2]*(m[1]==='-'?-1:1)
   const u=m[3]
   if (!u || u==='px') total+=part
   else {
    const pct=u==='%'?basis:u==='%x'?ref.w:u==='%y'?ref.h:u==='%cm'?ref.cm:ref.c
    if (!Number.isFinite(pct)) return fallback
    total+=part*pct/100
   }
   pos=token.lastIndex
  }
  return limit(total)
 }
 function adjustable(v) {
  return v==null || (v!=='fill' && v!=='default' && Number.isFinite(length(v,100,{w:100,h:100},NaN)))
 }
 function adjust(v,delta) {
  if (!delta && v!=null) return v
  if (v==null || typeof v==='number') return round(number(v)+delta)
  if (!adjustable(v)) return v
  let s=v.trim(), amount=delta
  const last=s.match(/(^|[+-])\s*(\d*\.?\d+)(?:px)?$/)
  if (last) {
   amount+=+last[2]*(last[1]==='-'?-1:1)
   s=s.slice(0,last.index).trim()
  }
  if (!s) return round(amount)
  return !round(amount)?s:s+(amount<0?' - ':' + ')+Math.abs(round(amount))+'px'
 }
 function viewport(doc,opts={}) {
  const w=clamp(number(opts.width||doc.width,480),1,32768)
  const h=clamp(number(opts.height||doc.height,270),1,32768)
  const safe=clamp(number(opts.safe),0,(Math.min(w,h)-1)/2)
  return {w,h,safe,inner:{x:safe,y:safe,w:w-2*safe,h:h-2*safe}}
 }
 function formLayout(doc,opts,safe) {
  const rows=new Map(), items=doc.items.slice()
  if (doc.form==='ModalFormData') items.push({id:'$submit',type:'button',text:doc.submit})
  const w=Math.max(10,Math.min(safe.w-16,opts.pocket?245:278))
  const left=safe.x+(safe.w-w)/2
  const top=doc.body?44:28
  let y=top
  for (const it of items) {
   if (opts.preview?it.visible===false:it.hidden) continue
   const height=({divider:6,spacer:12,image:56,header:18,label:16,slider:30,textField:32,dropdown:34})[it.type]
   const h=number(height,21)+(it.description?11:0)
   rows.set(it.id,{x:left+8,y,w:w-16,h})
   y+=h+4
  }
  const h=Math.max(10,Math.min(safe.h-16,y+5))
  const start=safe.y+(safe.h-h)/2
  for (const r of rows.values()) r.y+=start
  rows.card={x:left,y:start,w,h,top,content:y+5}
  return rows
 }
 function layout(doc,opts={}) {
  const safe=viewport(doc,opts).inner
  if (doc.kind!=='json') return formLayout(doc,opts,safe)
  const rows=new Map(),items=new Map(), children=new Map(), intrinsic=new Map()
  for (const item of doc.items) items.set(item.id,item)
  for (const item of items.values()) {
   if (!children.has(item.parent)) children.set(item.parent,[])
   children.get(item.parent).push(item)
  }
  function visible(it) {
   return it.visible!==false && (opts.preview || !it.hidden)
  }
  function extent(it,parent,depth) {
   if (intrinsic.has(it.id)) return intrinsic.get(it.id)
   const ref={w:parent.w,h:parent.h,c:0,cm:0}
   intrinsic.set(it.id,ref)
   const measure = /%c/.test(String(it.w)+String(it.h))
   let cw=0,ch=0,mw=0,mh=0
   if (measure && depth<128) {
    for (const child of children.get(it.id)||[]) {
     if (!visible(child)) continue
     const c=extent(child,parent,depth+1)
     cw+=c.w;ch+=c.h;mw=Math.max(mw,c.w);mh=Math.max(mh,c.h)
    }
    if (it.type==='label' && !children.has(it.id)) {
     cw=mw=Math.max(1,Array.from(String(it.text??'')).length)*6
     ch=mh=10
    }
   }
   const horizontal=()=>length(it.w,parent.w,{...ref,c:cw,cm:mw},parent.w)
   const vertical=()=>length(it.h,parent.h,{...ref,c:ch,cm:mh},parent.h)
   if (String(it.w).includes('%y')) {ref.h=vertical();ref.w=horizontal()}
   else {ref.w=horizontal();ref.h=vertical()}
   ref.w=clamp(ref.w,length(it.extra?.min_size?.[0],parent.w,ref),length(it.extra?.max_size?.[0],parent.w,ref,1e6))
   ref.h=clamp(ref.h,length(it.extra?.min_size?.[1],parent.h,ref),length(it.extra?.max_size?.[1],parent.h,ref,1e6))
   ref.w=Math.max(0,ref.w);ref.h=Math.max(0,ref.h)
   return ref
  }
  function put(it,box,parent,depth,cursor) {
   if (rows.has(it.id)) return
   const size=extent(it,box,depth)
   const {w,h}=size,from=pivot(box,it.from),to=pivot({x:0,y:0,w,h},it.to)
   const left=length(it.x,box.w,size),top=length(it.y,box.h,size)
   let x=from.x-to.x+left,y=from.y-to.y+top
   const axis=parent?.type==='stack_panel'?(parent.orientation==='horizontal'?'x':'y'):null
   if (axis==='x') x=box.x+cursor+left
   if (axis==='y') y=box.y+cursor+top
   const entry={x:limit(x),y:limit(y),w,h,parent:parent?.id??null,axis}
   rows.set(it.id,entry)
   if (depth>=128) return
   const stack=it.type==='stack_panel',horizontal=it.orientation==='horizontal'
   let pos=0,fill=0,used=0
   const kids=children.get(it.id)||[]
   if (stack) for (const child of kids) {
    if (!visible(child)) continue
    if ((horizontal?child.w:child.h)==='fill') fill++
    else {const d=extent(child,entry,depth+1);used+=horizontal?d.w:d.h}
   }
   for (const child of kids) {
    if (rows.has(child.id)) continue
    if (fill && (horizontal?child.w:child.h)==='fill') {
     const size=extent(child,entry,depth+1)
     size[horizontal?'w':'h']=Math.max(0,((horizontal?w:h)-used)/fill)
    }
    put(child,entry,it,depth+1,pos)
    if (stack && visible(child)) pos+=horizontal?rows.get(child.id).w:rows.get(child.id).h
   }
  }
  for (const it of items.values()) if (!items.has(it.parent)) put(it,safe,null,0,0)
  // Detached cycles remain inspectable, bounded and safe for the DOM.
  for (const it of items.values()) if (!rows.has(it.id)) put(it,safe,null,0,0)
  return rows
 }
 const bounce=x=>{
  const d=2.75
  if (x<1/d) return 7.5625*x*x
  if (x<2/d) return 7.5625*(x-1.5/d)**2+.75
  if (x<2.5/d) return 7.5625*(x-2.25/d)**2+.9375
  return 7.5625*(x-2.625/d)**2+.984375
 }
 function ease(mode,t) {
  if (!mode || t===0 || t===1) return t
  const m=String(mode).replace(/^(?:in_out|in|out)_/,'')
  const f=x=>{
   switch (m) {
    case 'quad':return x*x
    case 'cubic':return x**3
    case 'quart':return x**4
    case 'quint':return x**5
    case 'sine':return 1-Math.cos(x*Math.PI/2)
    case 'expo':return 2**(10*(x-1))
    case 'circ':return 1-Math.sqrt(1-x*x)
    case 'back':return x*x*(2.70158*x-1.70158)
    case 'bounce':return 1-bounce(1-x)
    case 'elastic':return -(2**(10*x-10))*Math.sin((10*x-10.75)*2*Math.PI/3)
    case 'spring':return 1-Math.exp(-6*x)*Math.cos(11*x)
    default:return x
   }
  }
  if (String(mode).startsWith('in_out_')) return t<.5?f(t*2)/2:1-f(2-2*t)/2
  return String(mode).startsWith('out_')?1-f(1-t):f(t)
 }
 const seconds=f=>clamp(number(f.duration,1),.001,3600)
 const frames=a=>Array.isArray(a.frames)&&a.frames.length?a.frames:[a]
 const frameCount=a=>clamp(Math.floor(number(a.frameCount,1)),1,4096)
 const frameRate=a=>clamp(number(a.fps,1),.01,240)
 const filmLength=a=>a.reversible?2*frameCount(a)-1:frameCount(a)
 const cycle=a=>a.type==='flip_book'?filmLength(a)/frameRate(a):frames(a).reduce((n,f)=>n+seconds(f),0)
 const duration=a=>Math.max(0,number(a.delay))+cycle(a)*clamp(Math.floor(number(a.repeat,1)),1,1000)
 function sample(a,time,img) {
  const period=cycle(a)
  let elapsed=time>=duration(a)?period:Math.max(0,time-number(a.delay))%period
  if (a.type==='flip_book') {
   const n=frameCount(a),i=Math.min(filmLength(a)-1,Math.floor(elapsed*frameRate(a)))
   const offset=(i<n?i:2*n-2-i)*clamp(number(a.frameStep,1),1,4096)
   const x=number(a.initialUV?.[0]), y=number(a.initialUV?.[1])
   // The game owns atlas layout. The editor estimates a single row or column.
   return img?.naturalHeight>img?.naturalWidth?[x,y+offset]:[x+offset,y]
  }
  const list=frames(a)
  for (const f of list) {
   const len=seconds(f)
   if (elapsed>len) {elapsed-=len;continue}
   const t=ease(f.easing||a.easing,clamp(elapsed/len,0,1))
   const mix=(x,y)=>round(number(x)+(number(y)-number(x))*t)
   return Array.isArray(f.from)?f.from.slice(0,2).map((v,i)=>mix(v,f.to?.[i])):mix(f.from,f.to)
  }
  return list[list.length-1].to
 }

 function add(owner,cls,tag='div',text) {
  const element=document.createElement(tag)
  if (cls) element.className=cls
  if (text!=null) element.textContent=String(text)
  owner.append(element)
  return element
 }
 function place(el,{x,y,w,h}) {
  const s=el.style
  s.left=round(x)+'px';s.top=round(y)+'px'
  s.width=round(Math.max(0,w))+'px';s.height=round(Math.max(0,h))+'px'
 }
 function color(value,fallback='#fff') {
  if (typeof value==='string' && /^#(?:[a-f\d]{3}|[a-f\d]{6}|[a-f\d]{8})$/i.test(value)) return value
  if (Array.isArray(value) && value.length>=3) return 'rgb('+value.slice(0,3).map(v=>Math.round(clamp(number(v),0,1)*255)).join(',')+')'
  return fallback
 }
 function textureURL(url) {
  return typeof url==='string' && /^(?:blob:|data:image\/(?:png|jpeg|webp);base64,)/i.test(url) ? url : ''
 }
 function crop(image,it) {
  const x=clamp(Math.round(number(it.uv?.[0])),0,image.naturalWidth-1)
  const y=clamp(Math.round(number(it.uv?.[1])),0,image.naturalHeight-1)
  const w=clamp(Math.round(number(it.uvSize?.[0],0))||image.naturalWidth,1,image.naturalWidth-x)
  const h=clamp(Math.round(number(it.uvSize?.[1],0))||image.naturalHeight,1,image.naturalHeight-y)
  const slice=Array.isArray(it.nineSlice)?it.nineSlice:Array(4).fill(it.nineSlice)
  const sides=[0,1,2,3].map(i=>clamp(Math.round(number(slice[i])),0,(i%2?h:w)-1))
  sides[2]=Math.min(sides[2],w-1-sides[0]);sides[3]=Math.min(sides[3],h-1-sides[1])
  return {uv:[x,y],uvSize:[w,h],nineSlice:sides}
 }
 function blit(canvas,img,it,w,h) {
  if (!img.naturalWidth || !img.naturalHeight) return
  const {uv:[x,y],uvSize:[sw,sh],nineSlice:[l,t,r,b]}=crop(img,it)
  const slice=l||t||r||b
  const dw=clamp(Math.round(slice?w:Math.min(sw,w*4)),1,1024),dh=clamp(Math.round(slice?h:Math.min(sh,h*4)),1,1024)
  canvas.width=dw;canvas.height=dh
  const ctx=canvas.getContext('2d')
  ctx.imageSmoothingEnabled=false
  if (!slice) ctx.drawImage(img,x,y,sw,sh,0,0,dw,dh)
  else {
   const sx=[x,x+l,x+sw-r,x+sw], sy=[y,y+t,y+sh-b,y+sh]
   const fx=Math.min(1,dw/(l+r||1)),fy=Math.min(1,dh/(t+b||1))
   const dx=[0,Math.round(l*fx),dw-Math.round(r*fx),dw]
   const dy=[0,Math.round(t*fy),dh-Math.round(b*fy),dh]
   for (let i=0;i<3;i++) for (let j=0;j<3;j++) {
    if (sx[i+1]===sx[i] || sy[j+1]===sy[j] || dx[i+1]<=dx[i] || dy[j+1]<=dy[j]) continue
    ctx.drawImage(img,sx[i],sy[j],sx[i+1]-sx[i],sy[j+1]-sy[j],
     dx[i],dy[j],dx[i+1]-dx[i],dy[j+1]-dy[j])
   }
  }
  // Tint the preview copy without losing the source's contrast or transparency.
  if (it.color) {
   ctx.fillStyle=color(it.color)
   if (ctx.fillStyle!=='#ffffff') {
    const data=ctx.getImageData(0,0,dw,dh)
    ctx.clearRect(0,0,1,1);ctx.fillRect(0,0,1,1)
    const tint=ctx.getImageData(0,0,1,1).data
    for (let i=0;i<data.data.length;i++) data.data[i]*=tint[i%4]/255
    ctx.putImageData(data,0,0)
   }
  }
 }
 function clip(it,extra) {
  const ratio=number(extra.clip_ratio)
  if (extra.clip_ratio==null || !extra.clip_direction) return ''
  const side={left:1,right:3,up:2,down:0}[extra.clip_direction]
  if (side==null) return ''
  return 'inset('+[0,1,2,3].map(n=>n===side?clamp((1-ratio)*100,0,100)+'%':'0').join(' ')+')'
 }
 const get=(values,key)=>typeof key==='string' && Object.prototype.hasOwnProperty.call(values,key)?values[key]:undefined
 function resolved(it,values) {
  const props={'#text':'text','#visible':'visible','#enabled':'enabled','#alpha':'alpha','#texture':'texture'}
  if (!Array.isArray(it.bindings) || !it.bindings.length) return it
  const node={...it}
  for (const b of it.bindings) {
   if (!b) continue
   if (b.binding_type==='view') {
    if (b.source_control_name || b.target_property_name!=='#visible') continue
    const condition=/^\(not \((#\w+) = ''\)\)$/.exec(b.source_property_name)
    if (!condition) continue
    const value=get(values,condition[1])
    if (value!=null) node.visible=String(value)!==''
    continue
   }
   const key=b.binding_name, target=b.binding_name_override||key
   const val=get(values,key)
   if (val==null) continue
   if (key===it.text) node.text=String(val)
   if (target==='#clip_ratio') node.extra={...it.extra,clip_ratio:val}
   else if (get(props,target)) node[props[target]]=val
  }
  return node
 }
 function create(container,hooks={}) {
  const t=hooks.t|| (s=>s)
  const stage=add(container,'sbc-stage')
  stage.tabIndex=0;stage.setAttribute('role','group')
  const surface=add(stage,'sbc-surface'),frame=add(surface,'sbc-frame')
  const card=add(frame,'sbc-card'),title=add(card,'sbc-title'),body=add(card,'sbc-description')
  const scroll=add(card,'sbc-scroll'),list=add(scroll,'sbc-list')
  const grid=add(surface,'sbc-grid'),safe=add(surface,'sbc-safe')
  const overlay=add(stage,'sbc-overlay')
  const halo=add(overlay,'sbc-halo'),cursor=add(overlay,'sbc-cursor')
  const hints=add(overlay,'sbc-hints'),band=add(overlay,'sbc-band')
  const readout=add(overlay,'sbc-readout'),vertical=add(overlay,'sbc-guide sbc-v'),horizontal=add(overlay,'sbc-guide sbc-h')
  let doc=null,opts={},rows=new Map(),items=new Map(),sel=[]
  let plane={w:0,h:0},zoom=1,tx=0,ty=0,manual=false,disposed=false,space=false
  let gesture=null,timer=0,moveFrame=0,animFrame=0,time=null,origin=0,span=0,animated=[]
  let qCamera=0,listener=null
  const nodes=new Map(),images=new Map(),pointers=new Map(),handles=[],groups=new Set()
  const cascade=it=>!!it.extra?.propagate_alpha || it.animation?.type==='alpha' && groups.has(it.id)
  for (const side of ['nw','n','ne','e','se','s','sw','w']) {
   const handle=add(cursor,'sbc-handle')
   handle.dataset.side=side;handle.style.cursor=side+'-resize'
   handle.style.left=(side.includes('e')?100:side.includes('w')?0:50)+'%'
   handle.style.top=(side.includes('s')?100:side.includes('n')?0:50)+'%'
   handles.push(handle)
  }
  const values=()=>opts.values||{}
  const form=()=>doc?.kind!=='json'
  const boxOf=id=>{
   const box=rows.get(id)
   return box && form()?shifted(box,0,-scroll.scrollTop):box
  }
  const world=p=>point((p.x-tx)/zoom,(p.y-ty)/zoom)
  const page=p=>point(tx+p.x*zoom,ty+p.y*zoom)
  const screenBox=b=>({...page(b),w:b.w*zoom,h:b.h*zoom})
  const local=e=>{
   const rect=stage.getBoundingClientRect()
   return point(e.clientX-rect.left,e.clientY-rect.top)
  }
  const center=()=>point(stage.clientWidth/2,stage.clientHeight/2)
  const parentBox=box=>rows.get(box.parent)||plane.inner
  const isRoot=it=>!it.parent && it.type==='panel' && (it.w==='100%' || it.w==null) && (it.h==='100%' || it.h==null)
  const readOnly=it=>!!(doc?.readOnly||it?.readOnly||opts.readOnly)
  function blocked(it) {
   if (!it || readOnly(it)) return true
   for (let obj=it;obj;obj=items.get(rows.get(obj.id)?.parent)) {
    if (obj.locked || obj.hidden) return true
   }
   return false
  }
  function movable(it) {
   return !blocked(it) && !isRoot(it) && adjustable(it.x) && adjustable(it.y)
  }
  function roots() {
   const marked=new Set(sel)
   return sel.filter(id=>{
    if (!rows.has(id)) return false
    for (let r=rows.get(id);r?.parent!=null;r=rows.get(r.parent)) if (marked.has(r.parent)) return false
    return true
   })
  }
  function select(ids) {
   if (same(ids,sel)) return
   sel=ids;selection()
   hooks.select?.([...ids])
  }
  function change(items) {
   const next={...doc,items}
   if (hooks.change) hooks.change(next)
   else render(next,{...opts,selected:sel})
  }
  function paintView() {
   surface.style.transform='translate('+round(tx)+'px,'+round(ty)+'px) scale('+zoom+')'
   stage.style.setProperty('--sbc-unit',1/zoom+'px')
   const step=clamp(number(opts.grid),0,1024)
   grid.hidden=opts.preview || !step || step*zoom<3
   if (!grid.hidden) grid.style.backgroundSize=step+'px '+step+'px'
   selection()
  }
  function viewAt(target,p,reference=world(p),auto=false) {
   manual=!auto
   const before=zoom
   zoom=clamp(number(target,1),.01,24)
   tx=p.x-zoom*reference.x;ty=p.y-zoom*reference.y
   paintView()
   if (before!==zoom) hooks.zoom?.(zoom)
   return zoom
  }
  function fit() {
   if (!doc || !stage.clientWidth || !stage.clientHeight) return zoom
   const gap=stage.clientWidth<520?25:55
   const z=Math.min((stage.clientWidth-gap)/plane.w,(stage.clientHeight-gap)/plane.h)
   return viewAt(z,center(),point(plane.w/2,plane.h/2),true)
  }
  function reveal(id) {
   const rect=rows.get(id)
   if (!rect) return
   if (form()) {
    const top=rect.y-rows.card.y-rows.card.top
    if (top<scroll.scrollTop) scroll.scrollTop=top
    else if (top+rect.h>scroll.scrollTop+scroll.clientHeight) scroll.scrollTop=top+rect.h-scroll.clientHeight
   }
   const b=screenBox(boxOf(id)),margin=16
   if (b.x<0||b.y<0||b.x+b.w>stage.clientWidth||b.y+b.h>stage.clientHeight) {
    if (b.w+margin*2<stage.clientWidth) tx=clamp(tx,tx+margin-b.x,tx+stage.clientWidth-margin-b.x-b.w)
    else tx+=center().x-b.x-b.w/2
    if (b.h+margin*2<stage.clientHeight) ty=clamp(ty,ty+margin-b.y,ty+stage.clientHeight-margin-b.y-b.h)
    else ty+=center().y-b.y-b.h/2
    manual=true;paintView()
   }
   selection()
  }
  function selection() {
   if (!doc) return
   const selected=sel.filter(id=>rows.has(id)&& !nodes.get(id)?.box.hidden)
   const previous=halo.children
   cursor.hidden=opts.preview || !selected.length
   if (cursor.hidden) {halo.replaceChildren();hints.replaceChildren();return}
   const many=selected.length>1
   for (let i=previous.length-1;i>=(many?selected.length:0);i--) previous[i].remove()
   const boxes=selected.map(id=>screenBox(boxOf(id)))
   if (many) boxes.forEach((b,i)=>place(previous[i]||add(halo,'sbc-highlight'),b))
   const b=many?bounds(boxes):boxes[0]
   const it=items.get(selected[0])
   if (form()) {
    const cardRect=screenBox(rows.card)
    const top=Math.max(b.y,cardRect.y+rows.card.top*zoom),end=Math.min(b.y+b.h,cardRect.y+cardRect.h)
    b.y=top;b.h=Math.max(0,end-top);cursor.hidden=!b.h
   }
   place(cursor,b)
   const resize=!many && !form() && movable(it) && adjustable(it.w) && adjustable(it.h) && !rows.get(it.id).axis
   for (const h of handles) {
    const side=h.dataset.side
    const fine=b.w>53&&b.h>53
    h.hidden=!resize || (!fine && side.length===1) || ((b.w<24 || b.h<24) && side!=='se')
   }
   cursor.classList.toggle('sbc-locked',blocked(it))
   hints.replaceChildren()
   if (!form() && !many && opts.anchors!==false && !isRoot(it)) {
    const row=rows.get(it.id)
    const from=page(pivot(parentBox(row),it.from)), to=page(pivot(row,it.to))
    const line=add(hints,'sbc-anchor-line')
    line.style.left=from.x+'px';line.style.top=from.y+'px'
    line.style.width=distance(from,to)+'px';line.style.transform='rotate('+Math.atan2(to.y-from.y,to.x-from.x)+'rad)'
    const pin=add(hints,'sbc-pin'),dot=add(hints,'sbc-origin')
    pin.style.left=from.x+'px';pin.style.top=from.y+'px'
    dot.style.left=to.x+'px';dot.style.top=to.y+'px'
   }
  }
  function image(owner,it,w,h) {
   const url=textureURL(hooks.texture?.(it.texture))
   const layer=add(owner,'sbc-image','canvas')
   layer.style.clipPath=clip(it,it.extra||{})
   const miss=()=>{
    layer.classList.add('sbc-missing')
    layer.title=String(it.texture||t('Image unavailable'))
   }
   if (!url) {miss();return}
   let img=images.get(url)
   if (!img) {
    img=new Image()
    if (images.size>=64) images.delete(images.keys().next().value)
    images.set(url,img)
    img.src=url
   }
   const draw=()=>{
    if (!disposed && layer.parentNode===owner && stage.contains(layer)) {
     if (img.naturalWidth) {
      const uv=time!=null && it.animation?.type==='flip_book'?sample(it.animation,time,img):it.uv
      blit(layer,img,{...it,uv},w,h)
     }
     else miss()
    }
   }
   if (img.complete) draw()
   else {img.addEventListener('load',draw,{once:true});img.addEventListener('error',miss,{once:true})}
  }
  function formFace(face,it,rect) {
   const id=it.id, text=String(it.text??'')
   let field
   const bind=(control,event,read)=>{
    control.disabled=!opts.preview || it.enabled===false
    control.setAttribute('aria-label',text||it.name||id)
    control.addEventListener(event,()=>hooks.interact?.(id,read?.()))
    return control
   }
   if (it.type==='button'||it.type==='closeButton'||id==='$submit') {
    field=bind(add(face,'sbc-button','button',text),'click')
    field.type='button'
    if (it.texture) image(field,it,16,16)
   } else if (it.type==='multiButtonRow') {
    for (const [i,b] of (Array.isArray(it.buttons)?it.buttons:[]).entries()) {
     const child=bind(add(face,'sbc-button','button',b.text),'click',()=>i)
     child.type='button';child.setAttribute('aria-label',String(b.text||i))
     child.disabled=child.disabled||b.enabled===false
    }
   } else if (it.type==='image' && it.action) {
    field=bind(add(face,'sbc-picture','button'),'click')
    field.type='button'
    field.setAttribute('aria-label',text||it.tooltip||it.name||id)
    image(field,it,rect.w,rect.h)
   } else if (it.type==='image') image(face,it,rect.w,rect.h)
   else if (it.type==='divider') add(face,'sbc-divider')
   else if (it.type!=='spacer') {
    const label=add(face,'sbc-form-label','span',text)
    if (it.type==='header') label.classList.add('sbc-header')
    if (['toggle','slider','textField','dropdown'].includes(it.type)) {
     const input=add(face,'sbc-field',it.type==='dropdown'?'select':'input')
     if (it.type==='toggle') {
      input.type='checkbox'
      bind(input,'change',()=>input.checked)
     } else if (it.type==='slider') {
      const value=add(label,'sbc-number','span')
      input.type='range';input.min=number(it.min);input.max=number(it.max,100);input.step=number(it.step,1)||1
      bind(input,'input',()=>{value.textContent=input.value;return Number(input.value)})
     } else if (it.type==='textField') {
      input.type='text';input.placeholder=String(it.placeholder||'')
      bind(input,'input',()=>input.value)
     } else {
      for (const [i,o] of (Array.isArray(it.options)?it.options:[]).entries()) add(input,'','option',o?.text??o).value=i
      bind(input,'change',()=>Number(input.value))
     }
     field=input
    }
   }
   if (it.description) add(face,'sbc-detail','small',it.description)
   return field
  }
  function syncField(field,it) {
   if (!field || field.tagName==='BUTTON') return
   if (field.type==='checkbox') field.checked=!!it.value
   else {
    const v=String(it.value??(it.type==='textField'?'':0))
    if (field.value!==v) field.value=v
    if (field.type==='range') field.parentNode.querySelector('.sbc-number').textContent=field.value
   }
  }
  function jsonFace(face,it,rect) {
   const extra=it.extra||{}
   if (it.type==='image' || it.texture) image(face,it,rect.w,rect.h)
   if (it.type==='label' || it.text!=null || it.type==='button') {
    const text=add(face,'sbc-label','span',it.text??'')
    text.style.color=color(it.color||extra.color)
    const px=number(extra.font_scale,1)*(extra.font_size==='small'?8:extra.font_size==='large'?14:10)
    text.style.fontSize=clamp(px,2,160)+'px'
    if (extra.shadow) text.style.textShadow='1px 1px #000b'
    const align=extra.text_alignment||it.from
    text.style.textAlign=String(align).includes('left')?'left':String(align).includes('right')?'right':'center'
   }
  }
  function update(it,rect,owner,base) {
   let row=nodes.get(it.id)
   if (!row) {
    const box=add(owner,'sbc-item')
    box.dataset.id=it.id
    row={box,face:add(box,'sbc-face')}
    nodes.set(it.id,row)
   }
   const {box,face}=row
   if (box.parentNode!==owner) owner.append(box)
   const type=String(it.type||'').replace(/[^\w]/g,'')
   const imageUrl=it.texture?textureURL(hooks.texture?.(it.texture)):''
   const signature=JSON.stringify([form(),type,it.text,it.color,it.texture,it.uv,it.uvSize,it.nineSlice,it.extra?.clip_ratio,
    it.extra?.clip_direction,it.extra?.font_size,it.extra?.text_alignment,it.extra?.font_scale,it.extra?.color,it.extra?.shadow,
    it.min,it.max,it.step,it.options,it.tooltip,it.buttons,it.description,it.placeholder,it.enabled,opts.preview,!!it.action,it.name,it.from])
   if (signature!==row.signature || imageUrl!==row.url || (it.nineSlice && (row.w!==rect.w || row.h!==rect.h))) {
    row.signature=signature;row.url=imageUrl;row.w=rect.w;row.h=rect.h
    face.replaceChildren()
    box.dataset.kind=type
    box.title=String(it.tooltip||(!opts.preview?it.name||it.ref||it.id:''))
    if (form()) row.field=formFace(face,it,rect)
    else jsonFace(face,it,rect)
   }
   syncField(row.field,it)
   const propagate=cascade(it)
   const alpha=clamp(number(it.alpha,1),0,1)
   box.style.opacity=propagate?alpha:''
   face.style.opacity=propagate?'':alpha
   box.hidden=opts.preview?it.visible===false:!!it.hidden
   box.classList.toggle('sbc-dim',it.visible===false || it.enabled===false)
   box.classList.toggle('sbc-inert',!!(it.locked||readOnly(it)))
   box.style.zIndex=String(clamp(Math.trunc(number(it.layer)),-10000,10000))
   box.style.overflow=it.extra?.clips_children?'hidden':''
   place(box,shifted(rect,-base.x,-base.y))
  }

  function draw() {
   const isForm=form(), F=isForm?doc:{...doc,items:doc.items.map(it=>resolved(it,values()))}
   rows=layout(F,opts)
   items=new Map(F.items.map(it=>[it.id,it]))
   groups.clear()
   for (const it of F.items) if (it.parent!=null) groups.add(it.parent)
   if (rows.has('$submit') && isForm && !items.has('$submit')) items.set('$submit',{id:'$submit',type:'button',text:doc.submit||t('Submit'),readOnly:true})
   for (const [id,row] of nodes) if (!rows.has(id)) {row.box.remove();nodes.delete(id)}
   place(surface,{x:0,y:0,w:plane.w,h:plane.h})
   stage.classList.toggle('sbc-preview',!!opts.preview)
   stage.classList.toggle('sbc-form',isForm)
   stage.classList.toggle('sbc-panning',!!opts.pan||space)
   stage.setAttribute('aria-label',t(opts.preview?'Preview':'Design canvas'))
   place(safe,plane.inner);safe.hidden=!plane.safe
   card.hidden=!isForm
   if (isForm) {
    const c=rows.card
    place(card,c)
    title.textContent=String(doc.title || doc.name || 'UI Designer')
    body.textContent=String(doc.body||'');body.hidden=!doc.body
    scroll.style.top=c.top+'px'
    list.style.height=c.content-c.top+'px'
   }
   const placed=new Set()
   function put(id) {
    if (placed.has(id)) return
    placed.add(id)
    const rect=rows.get(id),it=items.get(id)
    const p=rect.parent
    if (p!=null) put(p)
    const base=p!=null?rows.get(p):isForm?point(rows.card.x,rows.card.y+rows.card.top):point(0,0)
    const owner=p!=null?nodes.get(p).box:isForm?list:frame
    update(it,rect,owner,base)
   }
   // Detach stale parent relationships before reversing a nested group.
   for (const [id,row] of nodes) {
    const previous=row.box.parentElement?.dataset.id
    if (previous!=null && previous!==String(rows.get(id)?.parent)) row.box.remove()
   }
   for (const id of rows.keys()) put(id)
   const last=new Map()
   for (const id of rows.keys()) {
    const box=nodes.get(id).box, owner=box.parentNode
    const before=last.has(owner)?last.get(owner).nextSibling:owner===list?owner.firstChild:owner.firstChild?.nextSibling
    if (box!==before) owner.insertBefore(box,before||null)
    last.set(owner,box)
   }
   animated=isForm?[]:F.items.filter(i=>i.animation&&['alpha','offset','size','uv','flip_book'].includes(i.animation.type))
   span=animated.reduce((v,i)=>Math.max(v,duration(i.animation)),0)
   if (time!==null) sampleTime(time)
  }
  function sampleTime(value) {
   time=clamp(number(value),0,span)
   let resize=false
   const changed=new Map()
   for (const it of animated) {
    const node=nodes.get(it.id)
    if (!node) continue
    const val=sample(it.animation,time,images.get(node.url))
    if (it.animation.type==='alpha') (cascade(it)?node.box:node.face).style.opacity=clamp(number(val),0,1)
    else if (Array.isArray(val) && it.animation.type==='offset') {
     const row=rows.get(it.id)
     const p=parentBox(row)
     const x=length(val[0],p.w,row)-length(it.x,p.w,row)
     const y=length(val[1],p.h,row)-length(it.y,p.h,row)
     node.box.style.transform='translate('+x+'px,'+y+'px)'
    } else if (Array.isArray(val) && it.animation.type==='size') {
     resize=true;changed.set(it.id,{...it,w:val[0],h:val[1]})
    } else if (Array.isArray(val) && ['uv','flip_book'].includes(it.animation.type)) {
     const img=images.get(node.url),el=node.face.querySelector('canvas'),b=rows.get(it.id)
     const pos=val.join(',')
     if (img && el && el.dataset.uv!==pos) {
      el.dataset.uv=pos
      blit(el,img,{...it,uv:val},b.w,b.h)
     }
    }
   }
   if (resize) {
    const r=layout({...doc,items:doc.items.map(it=>changed.get(it.id)||it)},opts)
    for (const [id,b] of r) {
     const p=r.get(b.parent)||point(0,0),prior=rows.get(id),old=rows.get(prior.parent)||point(0,0)
     const el=nodes.get(id)
     if (el.motion || b.x-p.x!==prior.x-old.x || b.y-p.y!==prior.y-old.y || b.w!==prior.w || b.h!==prior.h) {
      place(el.box,shifted(b,-p.x,-p.y));el.motion=true
     }
    }
   }
   hooks.time?.(time,span)
   return time
  }
  function pause() {cancelAnimationFrame(animFrame);animFrame=0;return time||0}
  function seek(value) {pause();return sampleTime(value)}
  function play() {
   if (!span) return false
   pause()
   origin=performance.now()-((time||0)>=span?0:(time||0)*1000)
   function tick(now) {
    animFrame=0
    if (!disposed && sampleTime((now-origin)/1000)<span) animFrame=requestAnimationFrame(tick)
   }
   animFrame=requestAnimationFrame(tick)
   return true
  }
  function resetMotion() {
   pause();time=null
   for (const el of nodes.values()) {el.box.style.transform='';el.motion=false}
  }
  function render(next,options={}) {
   if (disposed) return
   if (!next || !Array.isArray(next.items)) throw new TypeError('UI document expected')
   const area=viewport(next,options),reset=!doc || doc.id!==next.id || doc.kind!==next.kind
   const resize=area.w!==plane.w||area.h!==plane.h
   if (gesture && (reset || resize || opts.preview!==options.preview || doc.items!==next.items && gesture.started)) cancel()
   if (reset || opts.preview!==options.preview || doc.items!==next.items && !options.preview) resetMotion()
   plane=area;opts=options;doc=next;sel=[...(opts.selected||[])]
   if (reset) {scroll.scrollTop=0;images.clear()}
   draw()
   if (reset||resize||!manual) fit()
   else paintView()
  }
  function reanchor(it,from,to) {
   const rect=rows.get(it.id)
   if (!rect || form() || rect.axis || !adjustable(it.x)|| !adjustable(it.y) || blocked(it)) return false
   const p=parentBox(rect),before=pivot(p,it.from),after=pivot(p,from)
   const a=pivot(rect,it.to),b=pivot(rect,to)
   it.x=adjust(it.x,before.x-after.x+b.x-a.x)
   it.y=adjust(it.y,before.y-after.y+b.y-a.y)
   it.from=from;it.to=to
   return true
  }
  function shift(ids,delta) {
   const changed=new Map()
   for (const id of ids) {
    const it=items.get(id), box=rows.get(id)
    if (!movable(it)||!box||box.axis) continue
    const d=delta(box,id)
    if (!d || (!d.x&&!d.y)) continue
    const c={...it}
    if (d.x) c.x=adjust(it.x,d.x)
    if (d.y) c.y=adjust(it.y,d.y)
    changed.set(id,c)
   }
   if (changed.size) change(doc.items.map(it=>changed.has(it.id)?{...it,x:changed.get(it.id).x,y:changed.get(it.id).y}:it))
   return !!changed.size
  }
  function reorder(id,nextId) {
   if (!items.has(id) || id===nextId || blocked(items.get(id))) return false
   const before=doc.items, old=before.find(it=>it.id===id)
   if (!old) return false
   const after=before.filter(it=>it.id!==id)
   let i=after.findIndex(it=>it.id===nextId)
   if (i<0) {
    i=after.length
    for (let j=after.length-1;j>=0;j--) if (after[j].parent===old.parent) {i=j+1;break}
   }
   after.splice(i,0,old)
   if (same(before,after)) return false
   change(after);return true
  }
  function nudge(dx,dy) {
   if (!doc || opts.preview) return false
   const ids=roots(),first=rows.get(ids[0])
   if ((form() || first?.axis) && first && ids.length===1) {
    const siblings=doc.items.filter(it=>rows.has(it.id)&&it.parent===items.get(ids[0]).parent)
    const index=siblings.findIndex(it=>it.id===ids[0]),dir=Math.sign(first.axis==='x'?dx:dy)
    if (!dir || index+dir<0 || index+dir>=siblings.length) return false
    return reorder(ids[0],siblings[index+(dir<0?-1:2)]?.id)
   }
   return shift(ids,()=>point(dx,dy))
  }
  function align(mode) {
   if (!doc || form() || opts.preview) return false
   const ids=roots().filter(id=>movable(items.get(id)) && !rows.get(id).axis)
   if (!ids.length) return false
   const rects=ids.map(id=>rows.get(id)), target=ids.length>1?bounds(rects):parentBox(rects[0])
   if (mode==='distributeX'|| mode==='distributeY') {
    if (ids.length<3) return false
    const axis=mode==='distributeX'?'x':'y',size=axis==='x'?'w':'h'
    const gap=(target[size]-rects.reduce((n,r)=>n+r[size],0))/(ids.length-1)
    let p=target[axis]
    const sorted=ids.sort((a,b)=>rows.get(a)[axis]-rows.get(b)[axis])
    return shift(sorted,r=>{
     const delta=round(p-r[axis])
     p+=r[size]+gap
     return axis==='x'?point(delta,0):point(0,delta)
    })
   }
   const x={left:0,centerX:.5,right:1}[mode],y={top:0,centerY:.5,bottom:1}[mode]
   return shift(ids,r=>point(x==null?0:target.x-r.x+(target.w-r.w)*x,y==null?0:target.y-r.y+(target.h-r.h)*y))
  }
  function snapLines(id,ids) {
   const selected=new Set(ids), x=[],y=[]
   const push=b=>{x.push(b.x,b.x+b.w/2,b.x+b.w);y.push(b.y,b.y+b.h/2,b.y+b.h)}
   push(plane.inner);push(parentBox(rows.get(id)))
   for (const [key,box] of rows) if (!selected.has(key)&&box.parent===rows.get(id).parent && !nodes.get(key)?.box.hidden) push(box)
   return {x,y}
  }
  function snap(lines,loc,step) {
   let d=5/zoom, target=null, shift=0
   if (opts.snap!==false) {
    for (const v of loc) for (const l of lines) if (Math.abs(l-v)<d) {
     shift=l-v;target=l;d=Math.abs(shift)
    }
    if (target==null && step>0) shift=Math.round(loc[0]/step)*step-loc[0]
   }
   return {target,shift}
  }
  function showInfo(b,x,y) {
   const r=screenBox(b)
   place(cursor,r);cursor.hidden=false
   readout.hidden=false
   readout.textContent=[round(b.x),round(b.y)].join(', ')+'   ·   '+round(b.w)+' × '+round(b.h)
   readout.style.left=clamp(r.x,0,Math.max(0,stage.clientWidth-148))+'px'
   readout.style.top=clamp(r.y+r.h+10,0,Math.max(0,stage.clientHeight-24))+'px'
   horizontal.hidden=y==null;vertical.hidden=x==null
   if (y!=null) horizontal.style.top=ty+y*zoom+'px'
   if (x!=null) vertical.style.left=tx+x*zoom+'px'
  }
  function reorderHit(g,p) {
   const left=rows.get(g.id).parent
   const axis=rows.get(g.id).axis==='x'?'x':'y',size=axis==='x'?'w':'h'
   const rect=boxOf(g.id)
   const seq=doc.items.filter(it=>rows.has(it.id) && rows.get(it.id).parent===left && it.id!==g.id && !it.hidden)
   const hit=seq.find(it=>{
    const box=boxOf(it.id)
    return p[axis]<box[axis]+box[size]/2
   })
   const ref=boxOf(hit?.id || seq[seq.length-1]?.id || g.id)
   const pos=ref[axis]+(hit?0:ref[size])
   const line=axis==='x'?vertical:horizontal
   line.hidden=false
   if (axis==='x') place(line,{x:tx+pos*zoom,y:ty+rect.y*zoom,w:2,h:rect.h*zoom})
   else place(line,{x:tx+rect.x*zoom,y:ty+pos*zoom,w:rect.w*zoom,h:2})
   g.next=hit?.id
   const offset=p[axis]-g.anchor[axis]
   g.node.style.transform=axis==='x'?'translateX('+offset+'px)':'translateY('+offset+'px)'
   place(cursor,screenBox(shifted(rect,axis==='x'?offset:0,axis==='y'?offset:0)))
  }
  function move(g,p) {
   const current=world(p),delta=point(current.x-g.anchor.x,current.y-g.anchor.y)
   if (g.kind==='pan') {
    viewAt(zoom,p,g.anchor)
    return
   }
   if (g.kind==='reorder') {
    if (form()) {
     const r=screenBox(rows.card)
     if (p.y<r.y+rows.card.top*zoom+12) scroll.scrollTop-=8
     else if (p.y>r.y+r.h-16) scroll.scrollTop+=8
    }
    reorderHit(g,current)
    return
   }
   if (g.kind==='band') {
    g.band={x:Math.min(current.x,g.anchor.x),y:Math.min(current.y,g.anchor.y),w:Math.abs(delta.x),h:Math.abs(delta.y)}
    place(band,screenBox(g.band));band.hidden=false
    return
   }
   const step=number(opts.grid),b=g.area
   if (g.kind==='move') {
    const dx=Math.round(delta.x),dy=Math.round(delta.y)
    const x=snap(g.lines.x,[b.x+dx,b.x+b.w/2+dx,b.x+b.w+dx],step)
    const y=snap(g.lines.y,[b.y+dy,b.y+b.h/2+dy,b.y+b.h+dy],step)
    g.d=point(dx+x.shift,dy+y.shift)
    const transform='translate('+g.d.x+'px,'+g.d.y+'px)'
    for (const id of g.ids) nodes.get(id).box.style.transform=transform
    halo.style.transform='translate('+g.d.x*zoom+'px,'+g.d.y*zoom+'px)'
    showInfo(shifted(b,g.d.x,g.d.y),x.target,y.target)
    return
   }
   const west=g.handle.includes('w'),north=g.handle.includes('n')
   const mx=west||g.handle.includes('e'),my=north||g.handle.includes('s')
   const dx=Math.round(delta.x),dy=Math.round(delta.y)
   const x=mx?snap(g.lines.x,[b.x+(west?0:b.w)+dx],step):{}
   const y=my?snap(g.lines.y,[b.y+(north?0:b.h)+dy],step):{}
   const w=mx?Math.max(1,b.w+(dx+x.shift)*(west?-1:1)):b.w
   const h=my?Math.max(1,b.h+(dy+y.shift)*(north?-1:1)):b.h
   const r={x:west?b.x+b.w-w:b.x,y:north?b.y+b.h-h:b.y,w,h}
   const parent=rows.get(b.parent)||point(0,0)
   place(g.node,shifted(r,-parent.x,-parent.y))
   showInfo(r,x.target,y.target)
   g.newBox=r
  }

  function beginPinch() {
   const [a,b]=pointers.values(),mid=middle(a,b)
   clear()
   gesture={kind:'pinch',anchor:world(mid),start:mid,dist:Math.max(1,distance(a,b)),zoom}
  }
  function clear() {
   const g=gesture
   gesture=null
   clearTimeout(timer);cancelAnimationFrame(moveFrame);moveFrame=0
   stage.classList.remove('sbc-dragging')
   for (const node of [band,readout,vertical,horizontal]) {node.hidden=true;node.removeAttribute('style')}
   halo.style.transform=''
   if (!g?.started) return
   if (g.kind==='move'||g.kind==='reorder'||g.kind==='resize') {
    for (const id of g.ids) if (nodes.has(id)) nodes.get(id).box.style.transform=''
    if (g.kind==='resize') {
     const parent=rows.get(g.area.parent)||point(0,0)
     place(g.node,shifted(g.area,-parent.x,-parent.y))
    }
    hooks.drag?.(false)
   }
   selection()
  }
  function cancel() {
   const active=!!gesture
   pointers.clear();clear();return active
  }
  function idFor(target) {
   const key=target.closest?.('.sbc-item')?.dataset.id
   if (key==='$submit' || !items.has(key)) return null
   return key
  }
  function context(id,e) {
   if (opts.preview) return
   cancel()
   if (id && !sel.includes(id)) select([id])
   hooks.context?.(id,e.clientX,e.clientY)
  }
  stage.onpointerdown=e=>{
   if (e.button>1 || !doc || disposed) return
   if (opts.preview && !space && !opts.pan && e.button===0 && e.target.closest('.sbc-card,button,select,input')) return
   const pos=local(e)
   e.preventDefault()
   stage.focus({preventScroll:true})
   pointers.set(e.pointerId,pos)
   if (stage.hasPointerCapture && e.isTrusted) stage.setPointerCapture(e.pointerId)
   if (pointers.size>1) {beginPinch();return}
   const handle=e.target.dataset.side
   const id=handle?sel[0]:idFor(e.target)
   const it=items.get(id)
   const multi=e.shiftKey||e.ctrlKey||e.metaKey||opts.multiple
   const pan=e.button===1||space||opts.pan||opts.preview
   const mode=pan?'pan':!it||isRoot(it)?(e.pointerType==='touch'&&!multi?'pan':'band'):
    (!blocked(it) && (form()||rows.get(id)?.axis))?'reorder':movable(it)?handle?'resize':'move':'tap'
   gesture={kind:mode,id,start:pos,anchor:world(pos),multi,handle,touch:e.pointerType==='touch',pan}
   if (!pan && e.pointerType==='touch') timer=setTimeout(()=>{if (gesture&&!gesture.started) context(id,e)},540)
  }
  function start(g) {
   clearTimeout(timer)
   if (g.kind==='tap') return
   g.started=true
   stage.classList.add('sbc-dragging')
   if (['move','resize','reorder'].includes(g.kind)) {
    if (!sel.includes(g.id) || g.kind==='reorder') select(g.multi && g.kind!=='reorder'?[...sel,g.id]:[g.id])
    if (disposed||gesture!==g) return
    if (time!==null) {resetMotion();draw()}
    g.ids=g.kind==='move'?roots().filter(id=>movable(items.get(id))&&!rows.get(id)?.axis):[g.id]
    if (!g.ids.length) {cancel();return}
    g.node=nodes.get(g.id).box
    g.lines=snapLines(g.id,g.ids)
    g.area=g.ids.length===1?rows.get(g.ids[0]):bounds(g.ids.map(id=>rows.get(id)))
    hints.replaceChildren()
    hooks.drag?.(true)
   }
  }
  stage.onpointermove=e=>{
   const g=gesture
   if (!g || !pointers.has(e.pointerId)) return
   e.preventDefault()
   const pos=local(e)
   pointers.set(e.pointerId,pos)
   if (g.kind==='pinch') {
    const [a,b]=pointers.values()
    viewAt(g.zoom*distance(a,b)/g.dist,middle(a,b),g.anchor)
    return
   }
   if (!g.started && distance(g.start,pos)>(g.touch?6:3)) start(g)
   if (gesture!==g || !g.started) return
   g.latest=pos
   if (!moveFrame) moveFrame=requestAnimationFrame(()=>{
    moveFrame=0
    if (gesture===g) move(g,g.latest)
   })
  }
  stage.onpointerup=e=>{
   if (!pointers.delete(e.pointerId)||!gesture) return
   if (pointers.size>1) {beginPinch();return}
   if (pointers.size===1) {
    const start=pointers.values().next().value
    gesture={kind:'pan',pan:true,start,anchor:world(start)}
    return
   }
   const g=gesture,id=g.id
   if (g.started && g.kind!=='pinch') move(g,local(e))
   clear()
   if (g.kind==='pinch'||g.pan) return
   if (!g.started) {
    if (!id) {if (!g.multi) select([]);return}
    if (g.multi) select(sel.includes(id)?sel.filter(x=>x!==id):[...sel,id])
    else select([id])
    if (listener?.id===id && performance.now()-listener.when<335 && distance(g.start,listener.pos)<8) {
     listener=null;hooks.inspect?.(id)
    } else listener={id,when:performance.now(),pos:g.start}
    return
   }
   listener=null
   if (g.kind==='move') shift(g.ids,()=>g.d)
   else if (g.kind==='reorder') reorder(id,g.next)
   else if (g.kind==='resize' && g.newBox) {
    const it=items.get(id),before=g.area,after=g.newBox
    const a=pivot(before,it.to),b=pivot(after,it.to)
    const ax=adjust(it.x,b.x-a.x),ay=adjust(it.y,b.y-a.y)
    const w=it.w==null?after.w:adjust(it.w,after.w-before.w)
    const h=it.h==null?after.h:adjust(it.h,after.h-before.h)
    if (w!==it.w || h!==it.h) change(doc.items.map(x=>x.id===id?{...x,x:ax,y:ay,w,h}:x))
   } else if (g.kind==='band' && g.band) {
    const b=g.band,set=new Set(g.multi?sel:[])
    for (const [key,r] of rows) {
     const it=items.get(key)
     if (!blocked(it) && !isRoot(it) && r.x>=b.x && r.y>=b.y && r.x+r.w<=b.x+b.w && r.y+r.h<=b.y+b.h) set.add(key)
    }
    select([...set])
   }
  }
  stage.onpointercancel=stage.onlostpointercapture=e=>{if(pointers.has(e.pointerId)) cancel()}
  stage.oncontextmenu=e=>{
   if (opts.preview) return
   e.preventDefault();e.stopPropagation()
   if (e.pointerType!=='touch') context(idFor(e.target),e)
  }
  stage.onwheel=e=>{
   if (!doc) return
   if (e.target.closest('.sbc-scroll') && !e.ctrlKey && scroll.scrollHeight>scroll.clientHeight) return
   e.preventDefault();e.stopPropagation()
   if (!gesture) viewAt(zoom*Math.exp(clamp(-e.deltaY*.002,-.6,.6)),local(e))
  }
  stage.ondragover=e=>{
   if (opts.preview||doc?.readOnly||opts.readOnly||e.dataTransfer?.files?.length) return
   if (Array.from(e.dataTransfer?.types||[]).some(k=>k==='text/plain'||k==='application/x-sb-ui')) e.preventDefault()
  }
  stage.ondrop=e=>{
   if (opts.preview||doc?.readOnly||opts.readOnly) return
   const type=e.dataTransfer?.getData('application/x-sb-ui')||e.dataTransfer?.getData('text/plain')
   if (!type || !/^[a-z0-9_:.@-]{1,160}$/i.test(type)) return
   e.preventDefault();e.stopPropagation()
   const p=world(local(e))
   hooks.drop?.(type,round(p.x),round(p.y))
  }
  stage.onkeydown=e=>{
   if (e.key==='Escape' && cancel()) {e.stopPropagation();e.preventDefault();return}
   if (e.target!==stage) return
   if (e.code==='Space') {space=true;stage.classList.add('sbc-panning');e.preventDefault()}
  }
  function releaseSpace() {
   space=false;stage.classList.toggle('sbc-panning',!!opts.pan)
  }
  function blur() {releaseSpace();cancel()}
  function keyup(e) {if (e.code==='Space') releaseSpace()}
  function keydown(e) {
   if (e.code==='Space' && !e.ctrlKey && !e.metaKey && !e.altKey && stage.matches(':hover') &&
    !e.composedPath().some(t=>t.matches?.('input,textarea,select,button,[contenteditable]'))) {
    e.preventDefault();space=true;stage.classList.add('sbc-panning')
   }
  }
  scroll.onscroll=()=>{if (!gesture?.started) selection()}
  scroll.onfocusin=e=>{if (opts.preview && e.target.closest('.sbc-field')) e.target.scrollIntoView({block:'nearest'})}
  window.addEventListener('keydown',keydown)
  window.addEventListener('keyup',keyup)
  window.addEventListener('blur',blur)
  const observer=new ResizeObserver(()=>{
   cancelAnimationFrame(qCamera)
   qCamera=requestAnimationFrame(()=>{if (!disposed && !manual) fit()})
  })
  observer.observe(stage)
  clear();cursor.hidden=true
  return {
   render,fit,align,reanchor,nudge,reveal,play,pause,seek,cancel,
   zoom(value) {return value==null?zoom:viewAt(value,center())},
   rect(id) {const r=rows.get(id);return r?dims(r):null},
   duration:()=>span,
   destroy() {
    disposed=true;observer.disconnect();cancel();pause()
    cancelAnimationFrame(qCamera)
    window.removeEventListener('keydown',keydown)
    window.removeEventListener('keyup',keyup)
    window.removeEventListener('blur',blur)
    nodes.clear();images.clear();stage.remove()
   }
  }
 }

 function textureEditor(host,url,item,onChange,t=s=>s) {
  const wrap=add(host,'sbc-texture'),tabs=add(wrap,'sbc-tabs')
  const button=(owner,label,fn)=>{
   const b=add(owner,'','button',t(label));b.type='button';b.onclick=fn;return b
  }
  const cropTab=button(tabs,'Crop',()=>mode(false)),sliceTab=button(tabs,'Nine-slice',()=>mode(true))
  const area=add(wrap,'sbc-area'),image=add(area,'','img'),box=add(area,'sbc-crop')
  image.draggable=false;image.alt=''
  const edges=[0,1,2,3].map(i=>{
   const el=add(area,'sbc-edge')
   el.dataset.edge=i;el.classList.add(i%2?'sbc-edge-y':'sbc-edge-x');return el
  })
  const inputBar=add(wrap,'sbc-inputs')
  const inputs=edges.map((_,i)=>{
   const input=add(inputBar,'','input')
   input.type='number';input.min='0';input.step='1'
   input.onchange=()=>{
    if (!state) return
    const value=number(input.value)
    if (sliced) state.nineSlice[i]=value
    else (i<2?state.uv:state.uvSize)[i%2]=value
    draw()
   }
   return input
  })
  const preview=add(wrap,'sbc-strip'),a=add(preview,'','canvas'),b=add(preview,'','canvas')
  const actions=add(wrap,'sbc-tabs')
  button(actions,'Reset',()=>{if (state) {state=crop(image,{});draw()}})
  const apply=button(actions,'Apply',()=>{
   if (!state) return
   onChange?.(crop(image,state))
  })
  let sliced=false,state=null,drag=null
  function mode(useSlice) {
   sliced=useSlice
   cropTab.setAttribute('aria-pressed',String(!sliced));sliceTab.setAttribute('aria-pressed',String(sliced))
   area.classList.toggle('sbc-slice',sliced)
   draw()
  }
  function draw() {
   apply.disabled=!state
   if (!state) return
   state=crop(image,state)
   const {uv:[x,y],uvSize:[w,h],nineSlice:[l,top,r,bottom]}=state
   const px=n=>round(n/image.naturalWidth*100)+'%',py=n=>round(n/image.naturalHeight*100)+'%'
   Object.assign(box.style,{left:px(x),top:py(y),width:px(w),height:py(h)})
   const pos=sliced?[x+l,y+top,x+w-r,y+h-bottom]:[x,y,x+w,y+h]
   const dims=sliced?state.nineSlice:[x,y,w,h]
   const keys=sliced?['←','↑','→','↓']:['X','Y','W','H']
   edges.forEach((edge,i)=>{
    edge.style[i%2?'top':'left']=(i%2?py:px)(pos[i])
    inputs[i].value=dims[i]
    inputs[i].title=keys[i]
    inputs[i].setAttribute('aria-label',t(sliced?'Nine-slice':'Crop')+' '+keys[i])
   })
   blit(a,image,state,32,32)
   blit(b,image,state,100,32)
  }
  function pixel(e) {
   const rect=area.getBoundingClientRect()
   return [Math.round((e.clientX-rect.left)*image.naturalWidth/rect.width),
    Math.round((e.clientY-rect.top)*image.naturalHeight/rect.height)]
  }
  area.onpointerdown=e=>{
   if (drag || !state) return
   e.preventDefault()
   if (e.isTrusted) area.setPointerCapture(e.pointerId)
   const [x,y]=state.uv,[w,h]=state.uvSize
   drag={id:e.pointerId,edge:e.target.dataset.edge,start:pixel(e),x,y,w,h,original:crop(image,state)}
  }
  area.onpointermove=e=>{
   if (!drag||e.pointerId!==drag.id) return
   const {x,y,w,h,start}=drag,[ix,iy]=pixel(e)
   const edge=Number(drag.edge)
   if (Number.isInteger(edge)) {
    if (sliced) state.nineSlice[edge]=[ix-x,iy-y,x+w-ix,y+h-iy][edge]
    else if (edge===0) {state.uv[0]=clamp(ix,0,x+w-1);state.uvSize[0]=x+w-state.uv[0]}
    else if (edge===1) {state.uv[1]=clamp(iy,0,y+h-1);state.uvSize[1]=y+h-state.uv[1]}
    else state.uvSize[edge-2]=Math.max(1,edge===2?ix-x:iy-y)
   } else if (!sliced) {
    state.uv=[clamp(x+ix-start[0],0,image.naturalWidth-w),clamp(y+iy-start[1],0,image.naturalHeight-h)]
   }
   draw()
  }
  area.onpointerup=()=>{drag=null}
  area.onpointercancel=area.onlostpointercapture=()=>{if (drag){state=drag.original;drag=null;draw()}}
  image.onload=()=>{state=crop(image,item);mode(false)}
  image.onerror=()=>{wrap.replaceChildren();wrap.textContent=t('Image unavailable')}
  mode(false)
  if (textureURL(url)) image.src=url
  else image.onerror()
  return {destroy(){image.onload=image.onerror=null;wrap.remove()}}
 }
 globalThis.SBCanvas={create,layout,anchor,sample,adjust,textureEditor}
})()
