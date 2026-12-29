// Superior Bridge • IMe and hirxs • GPL-3.0
// JSON UI document adapter. No filesystem access, evaluation of expressions, or script execution.
(() => {
'use strict'
const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key)
const object = x => !!x && typeof x === 'object' && !Array.isArray(x)
const clone = x => x === undefined ? undefined : JSON.parse(JSON.stringify(x))
const equal = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b)
const vector = x => Array.isArray(x) && x.length === 2
const record = () => Object.create(null)
const put = (o,k,v) => Object.defineProperty(o,k,{value:v,writable:true,enumerable:true,configurable:true})
const ui = 'RP/ui/', defsPath = ui + '_ui_defs.json', hudPath = ui + 'hud_screen.json', globalsPath = ui + '_global_variables.json'
const builtins = new Set(['hud_screen','inventory_screen','server_form','start_screen','pause_screen','common','ui_common','_ui_defs','_global_variables'])
const anchors = ['top_left','top_middle','top_right','left_middle','center','right_middle','bottom_left','bottom_middle','bottom_right']
const anchor = s => ({middle_left:'left_middle',middle_right:'right_middle',top_center:'top_middle',bottom_center:'bottom_middle'})[s] || s
const types = new Set('panel stack_panel input_panel grid collection_panel image label custom button scrollbar_box scrollbar_track scroll_track scroll_view slider slider_box toggle edit_box dropdown screen selection_wheel factory'.split(' '))
const fields = {type:'type',from:'anchor_from',to:'anchor_to',alpha:'alpha',visible:'visible',enabled:'enabled',layer:'layer',text:'text',texture:'texture',color:'color',uv:'uv',uvSize:'uv_size',nineSlice:'nineslice_size',orientation:'orientation',bindings:'bindings'}
const reserved = new Set([...Object.values(fields),'size','offset','controls'])
const baseName = key => key.split('@')[0]
const reference = key => key.includes('@') ? key.slice(key.indexOf('@')+1) : ''
const encode = name => String(name).replace(/[^A-Za-z0-9_]/g,'_').slice(0,60) || 'designer'
const refKey = (name,ns) => name.includes('.') ? name : ns + '.' + name
const issue = (severity,code,id,message) => ({severity,code,id,message})
const color = value => typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)
  ? [1,3,5].map(i => parseInt(value.slice(i, i+2),16) / 255) : value
const uncolor = value => Array.isArray(value) && value.length === 3 && value.every(x => Number.isFinite(x) && x>=0 && x<=1)
  ? '#' + value.map(x=>Math.round(255*x).toString(16).padStart(2,'0')).join('') : value

// Retain concrete member ranges. Editing a value never reformats its siblings.
// Ambiguous duplicate object keys are rejected instead of silently merging them.
function read(text) {
  if (typeof text !== 'string' || text.length > 8388608) throw TypeError('Expected a JSON UI document of at most 8 MiB.')
  let i = text.charCodeAt(0) === 0xfeff ? 1 : 0, visits=0
  const syntax = message => {
    const lines = text.slice(0,i).split('\n')
    const err = SyntaxError(message+' ('+lines.length+':'+(lines[lines.length-1].length+1)+')')
    err.offset=i; err.line=lines.length; err.column=lines[lines.length-1].length+1
    throw err
  }
  const skip = () => {
    while (i < text.length) {
      if (/[ \t\n\r]/.test(text[i])) i++
      else if (text.startsWith('//',i)) { i+=2; while(i<text.length && !/[\r\n]/.test(text[i])) i++ }
      else if (text.startsWith('/*',i)) {
        const end=text.indexOf('*/',i+2)
        if (end<0) syntax('Unclosed comment')
        i=end+2
      } else break
    }
  }
  const literal = () => {
    const a=i
    if (text[i] === '"') {
      i++
      while (i<text.length && text[i] !== '"') { if (text[i]==='\\') i++; i++ }
      if (i>=text.length) syntax('Unclosed string')
      i++
    } else while (i<text.length && !/[\s,\]}/]/.test(text[i])) i++
    try {
      const value=JSON.parse(text.slice(a,i))
      if(typeof value==='number'&&!Number.isFinite(value)) syntax('Invalid number')
      return value
    } catch (_) { syntax('Invalid JSON value') }
  }
  const node = depth => {
    if (depth>144 || ++visits>180000) syntax('Document exceeds visual editing limits')
    const start=i, array=text[i]==='['
    if (!array && text[i]!=='{') return {start,value:literal(),end:i}
    const end=array?']':'}', entries=new Map(), value=array?[]:record()
    i++; skip()
    while (text[i]!==end) {
      const left=i
      let key=entries.size
      if (!array) {
        if (text[i]!=='"') syntax('Expected a quoted key')
        key=literal()
        if (entries.has(key)) syntax('Duplicate property '+key)
        skip()
        if (text[i]!==':') syntax('Expected a colon')
        i++; skip()
      }
      const child=node(depth+1)
      child.left=left
      entries.set(key,child)
      value[key]=child.value
      skip()
      if (text[i]===end) break
      if (text[i]!==',') syntax('Expected a comma')
      child.comma=i++
      skip()
    }
    return {start,end:++i,value,entries}
  }
  skip()
  const root=node(0)
  skip()
  if (i!==text.length || !object(root.value)) syntax('Expected one JSON UI object')
  return root
}

// A structural edit reuses old object and control bytes wherever possible.
// Explicit removal only consumes that property's tokens and one separator.
function print(text, root, value, origins=new WeakMap()) {
  const nl=text.includes('\r\n')?'\r\n':'\n'
  const indent=(text.match(/\n([ \t]+)"/)||[])[1]||'  '
  function draw(ast, v, pad) {
    const old=ast?.value
    if (old===v) return text.slice(ast.start,ast.end)
    const nested = object(v) || Array.isArray(v)
    if (!nested || !ast?.entries || Array.isArray(old)!==Array.isArray(v)) {
      return JSON.stringify(v,null,indent).replace(/\n/g,nl+pad)
    }
    const sub=pad+indent
    const arr=Array.isArray(v), keys=arr?v.map((_,i)=>i):Object.keys(v)
    const first=ast.start+1
    let s=text[ast.start], count=0
    const oldKeys=[...ast.entries.keys()]
    // Keep source order for objects. Arrays follow the designer hierarchy.
    const order=arr ? keys : oldKeys.filter(k=>own(v,k)).concat(keys.filter(k=>!ast.entries.has(k)))
    const suffix=oldKeys.length ? ast.entries.get(oldKeys[oldKeys.length-1]) : null
    let afterComma=''
    let tail=suffix ? suffix.comma!=null ? suffix.comma+1 : suffix.end : first
    const lines=text.slice(first,ast.end-1).includes('\n')
    const added=lines ? nl+sub : (oldKeys.length?' ':'')
    for (const key of order) {
      const entry=ast.entries.get(key)
      const original = origins.get(v[key]) || entry
      if (count++) {s+=','+afterComma;afterComma=''}
      if (entry) {
        s+=text.slice(entry.before,entry.start)
      } else s+=added+(arr?'':JSON.stringify(key)+': ')
      s+=draw(original,v[key],sub)
      if (entry?.comma!=null) s+=text.slice(entry.end,entry.comma)
      // Keep a final inline comment beside its original property on append.
      if (entry && entry===suffix && count<order.length) {
        afterComma=/^[ \t]*(?:\/\/[^\r\n]*|\/\*[\s\S]*?\*\/)/.exec(text.slice(tail,ast.end-1))?.[0]||''
        tail+=afterComma.length
      }
    }
    if (suffix?.comma!=null && count) s+=','
    return s+text.slice(tail,ast.end)
  }
  function position(ast) {
    if (!ast.entries) return
    let before=ast.start+1
    for(const entry of ast.entries.values()) {
      entry.before=before
      before=entry.comma!=null?entry.comma+1:entry.end
      position(entry)
    }
  }
  position(root)
  if (match(root.value,value)) return text
  const result=text.slice(0,root.start)+draw(root,value,'')+text.slice(root.end)
  // A second parse also protects edits around trailing commas and comments.
  if (!match(read(result).value,value)) throw Error('Cannot preserve the edited JSON safely.')
  return result
}
function match(a,b) {
  if (a===b) return true
  if (!a || !b || typeof a!=='object' || typeof b!=='object' || Array.isArray(a)!==Array.isArray(b)) return false
  const keys=Object.keys(a)
  return keys.length===Object.keys(b).length && keys.every(k=>own(b,k)&&match(a[k],b[k]))
}
// Cache only parsed definitions. The project still owns its source text.
const definitions=new WeakMap()
function cached(files,src,data) {
  if (typeof data!=='string') return data
  let values=definitions.get(files)
  if (!values) { values=new Map();definitions.set(files,values) }
  const hit=values.get(src)
  if(hit?.source===data) return hit.value
  const value=read(data).value
  values.set(src,{source:data,value})
  return value
}
function catalog(context, path, root) {
  const refs=new Map(), globals=record(), files=context.files||{}, conflicts=new Set()
  const add=(value,src)=>{
    if (typeof value?.namespace!=='string') return
    for (const [key,item] of Object.entries(value)) if (object(item) && !key.startsWith('$')) {
      const ref=value.namespace+'.'+baseName(key)
      if (refs.has(ref)) conflicts.add(ref)
      refs.set(ref,{key,item,path:src,namespace:value.namespace})
    }
  }
  for (const [src,data] of Object.entries(files)) {
    if (src===path || !/^RP\/ui\/.+\.json$/i.test(src) || src===defsPath) continue
    try {
      const value=cached(files,src,data)
      if (src===globalsPath) Object.assign(globals,value)
      else add(value,src)
    } catch (_) { /* Other files may be mid-edit. Report unresolved references separately. */ }
  }
  if (root) add(root,path)
  return {refs,globals,conflicts}
}
function resolve(catalog, name, ns, seen=new Set()) {
  const key=refKey(name,ns)
  if (!name || seen.has(key) || seen.size>64) return {}
  const found=catalog.refs.get(key)
  if (!found) return {}
  seen.add(key)
  const ref=reference(found.key)
  return {...resolve(catalog,ref,found.namespace,seen),...found.item}
}
function expand(value, variables, n=0) {
  if (n>8) return value
  if (Array.isArray(value)) return value.map(x=>expand(x,variables,n+1))
  if (typeof value!=='string' || value[0]!=='$' || !own(variables,value)) return value
  return expand(variables[value],variables,n+1)
}


// Only reveal chains whose semantics can be represented without script events.
// Complex animation definitions remain in the source and can be edited as code.
function motion(item,raw,lib,ns) {
  const keys=['alpha','offset','size','uv'].filter(k=>typeof raw[k]==='string'&&raw[k][0]==='@')
  if(keys.length!==1) return
  const key=keys[0], frames=[], seen=new Set()
  let link=raw[key], delay=0
  while(link) {
    if (typeof link!=='string' || link[0]!=='@' || seen.has(link) || seen.size>128) return
    seen.add(link)
    const found=lib.refs.get(refKey(link.slice(1),ns))
    if(!found) return
    ns=found.namespace
    const a=found.item
    if(key==='uv' && a.anim_type==='flip_book' && vector(a.initial_uv) &&
       [a.frame_count,a.frame_step,a.fps].every(v=>Number.isFinite(v)&&v>0) &&
       Object.keys(a).every(k=>['anim_type','initial_uv','frame_count','frame_step','fps','reversible'].includes(k))) {
      item.animation={type:'flip_book',initialUV:clone(a.initial_uv),frameCount:a.frame_count,frameStep:a.frame_step,fps:a.fps,reversible:a.reversible===true}
      item.uv=clone(a.initial_uv)
      return
    }
    if (key==='uv' || !Number.isFinite(a.duration) || a.duration<=0) return
    if (Object.keys(a).some(k=>!['anim_type','from','to','duration','easing','next'].includes(k))) return
    if (a.anim_type==='wait' && !frames.length) delay+=a.duration
    else if(a.anim_type===key) {
      const ok=v=>key==='alpha' ? Number.isFinite(v)&&v>=0&&v<=1 : vector(v)&&v.every(x=>typeof x==='string'||Number.isFinite(x))
      if(!ok(a.from)||!ok(a.to)||a.easing && !easing.test(a.easing)) return
      frames.push({from:clone(a.from),to:clone(a.to),duration:a.duration,easing:a.easing||'linear'})
    } else return
    link=a.next
  }
  if(!frames.length||frames.length>128) return
  const end=frames[frames.length-1].to
  item.animation={type:key,delay,repeat:1,...frames[0]}
  if(frames.length>1) item.animation.frames=frames
  if(key==='alpha') item.alpha=end
  if(key==='offset') [item.x,item.y]=end
  if(key==='size') [item.w,item.h]=end
}

function decode(text,path,context) {
  const ast=read(text), root=ast.value
  if (typeof root.namespace!=='string' || !root.namespace.trim()) throw SyntaxError('A JSON UI file needs a namespace.')
  const ns=root.namespace, lib=catalog(context,path,root)
  const id=path.split('/').pop().replace(/\.jsonc?$/i,''), entries=new Map(), items=[]
  let seq=0
  function visit(body,key,parent,env,wrapper) {
    const data=body.value, name=baseName(key), ref=reference(key)
    const uid='control_'+(++seq)
    const values={...resolve(lib,ref,ns),...data}
    const vars=Object.create(null)
    Object.assign(vars,env)
    for (const [k,v] of Object.entries(values)) if(k.startsWith('$') && k.endsWith('|default')) vars[k.slice(0,-8)]=v
    for (const [k,v] of Object.entries(values)) if(k.startsWith('$') && !k.endsWith('|default')) vars[k]=v
    const get=k=>expand(values[k],vars)
    const off=get('offset'), size=get('size')
    const item={id:uid,name,parent,ref,type:get('type')|| (data.factory?'factory':'panel'),
      x:vector(off)?off[0]:0,y:vector(off)?off[1]:0,w:vector(size)?size[0]:'100%',h:vector(size)?size[1]:'100%',
      from:'center',to:'center',alpha:1,layer:0,enabled:true,visible:true,
      extra:record(),range:[body.start,body.end]}
    for(const [field,native] of Object.entries(fields)) if (own(values,native)) {
      const v=get(native)
      item[field]=field==='color'?uncolor(v):v
    }
    motion(item,data,lib,ns)
    for(const [k,v] of Object.entries(data)) if (!reserved.has(k)) item.extra[k]=v
    if (!types.has(item.type) || (!data.type && !ref) || data.factory || data.modifications || data.controls && !Array.isArray(data.controls)) item.readOnly=true
    const controls=body.entries.get('controls')
    const parts=[]
    if (Array.isArray(data.controls)) for (const child of controls.entries.values()) {
      if (!object(child.value) || child.entries.size!==1) { item.readOnly=true; break }
      const [childKey, childBody]=[...child.entries][0]
      if (!object(childBody.value)) { item.readOnly=true; break }
      parts.push([childBody,childKey,uid,vars,child])
    }
    entries.set(uid,{key,body,wrapper,item})
    items.push(item)
    if (!item.readOnly || parts.length===data.controls?.length) for(const args of parts) visit(...args)
  }
  for (const [key,body] of ast.entries) {
    if (!object(body.value) || body.value.anim_type || key.startsWith('$') || key==='variables') continue
    const v=body.value
    if (v.type || v.factory || v.controls || v.modifications || reference(key)) visit(body,key,null,lib.globals)
  }
  const doc={version:1,kind:'json',id,path,name:id,namespace:ns,width:640,height:360,items,source:text,register:false,mount:'none'}
  return {doc,ast,entries,lib}
}
function parse(text,path='RP/ui/imported.json',context={}) { return decode(text,path,context).doc }


// The native HUD exposes each of these names in a particular type context.
// Keep type-dependent pairings together so visual presets and validation agree.
function bindingOptions(type) {
  const choices=[]
  if(type==='image') choices.push(['#exp_progress','#clip_ratio','XP progress'])
  if(type==='label') choices.push(['#level_number','#text','Player level'],['#hud_title_text_string','#text','Title'])
  choices.push(['#hud_visible','#visible','HUD visible'],['#show_survival_ui','#visible','Survival UI'],['#is_spectator_mode','#visible','Spectator mode'])
  return choices
}
function bind(item,source) {
  const known=bindingOptions(item.type), pair=known.find(x=>x[0]===source)
  if (!pair || (item.bindings!=null && !Array.isArray(item.bindings))) throw Error('Check the binding definition.')
  const target=pair[1]
  const bindings=(item.bindings||[]).filter(row=>{
    if(!object(row) || !['global',undefined].includes(row.binding_type) ||
       Object.keys(row).some(k=>!['binding_name','binding_name_override','binding_type'].includes(k))) return true
    const old=known.find(x=>x[0]===row.binding_name)
    if(!old || old[1]!==target) return true
    if(!row.binding_name_override) return item.text!==row.binding_name
    return row.binding_name_override!==target
  })
  const binding={binding_type:'global',binding_name:source}
  const patch={bindings:[...bindings,binding]}
  if(source==='#level_number') patch.text=source
  else {
    binding.binding_name_override=target
    if (target==='#text') patch.text=target
    if (target==='#clip_ratio') patch.extra={...item.extra,clip_direction:item.extra?.clip_direction||'left',clip_pixelperfect:item.extra?.clip_pixelperfect??false}
  }
  return patch
}
function structure(doc,issues) {
  const byId=new Map(), groups=new Map(), children=new Map(), names=new Map()
  const error=(n,code,message)=>issues.push(issue('error',code,n.id,message))
  for(const item of doc.items) {
    const parent=item.parent||null, name=item.name||item.id
    if (!item.id || byId.has(item.id)) error(item,'duplicate-id','Use a unique element identifier.')
    if (!groups.has(parent)) { groups.set(parent,[]); children.set(parent,new Set()) }
    if (children.get(parent).has(name)) {
      // Some vanilla files declare alternative controls with the same base
      // name but different inheritance targets. Preserve both declarations.
      const other=groups.get(parent).find(n=>(n.name||n.id)===name)
      if (item.ref!==other.ref && typeof doc.source==='string') issues.push(issue('warning','alternate',item.id,'Check the alternative controls with this name.'))
      else error(item,'duplicate-name','Two controls in the same container have this name.')
    }
    children.get(parent).add(name)
    groups.get(parent).push(item)
    byId.set(item.id,item)
    names.set(name,item)
  }
  for (const item of doc.items) {
    let current=item
    const seen=new Set()
    while(current.parent) {
      if (seen.has(current.id) || seen.size>=64) { error(item,'cycle','The parent chain loops or is too deep.'); break }
      seen.add(current.id)
      current=byId.get(current.parent)
      if(!current) {error(item,'parent','Choose an existing parent.');break}
    }
  }
  return {byId,groups,names}
}
const easing = /^(linear|spring|(in|out|in_out)_(quad|cubic|quart|quint|sine|expo|circ|bounce|back|elastic))$/
function animationList(anim) {
  if(anim?.type==='flip_book') {
    const {initialUV=[0,0],frameCount,frameStep,fps,reversible}=anim
    if(!vector(initialUV)||!initialUV.every(n=>Number.isInteger(n)&&n>=0)||
       ![frameCount,frameStep].every(n=>Number.isInteger(n)&&n>0&&n<=4096)||
       !Number.isFinite(fps)||fps<=0||fps>240) throw Error('Check the first pixel, frame count, step and playback speed.')
    return [{anim_type:'flip_book',initial_uv:initialUV,frame_count:frameCount,frame_step:frameStep,fps,reversible:!!reversible}]
  }
  if(!object(anim)||!['alpha','offset','size'].includes(anim.type)) throw Error('Choose an alpha, offset or size transition.')
  const frames=anim.frames?.length ? anim.frames : [anim]
  const repeat=Number(anim.repeat??1), delay=Number(anim.delay??0)
  if(!Number.isInteger(repeat)||repeat<1||repeat>32||!Number.isFinite(delay)||delay<0||frames.length*repeat>128) throw Error('Use 1–32 repetitions, a non-negative delay and up to 128 steps.')
  const result=[]
  if(delay>0) result.push({anim_type:'wait',duration:delay})
  for(let i=0;i<repeat;i++) for(const f of frames) {
    const duration=Number(f.duration??anim.duration??1), curve=f.easing||anim.easing||'linear'
    const valid=v=>anim.type==='alpha'?Number.isFinite(v)&&v>=0&&v<=1:vector(v)&&v.every(n=>Number.isFinite(n)||typeof n==='string')
    if (!valid(f.from)||!valid(f.to)||!Number.isFinite(duration)||duration<=0||!easing.test(curve)) throw Error('Check the transition endpoints, easing and duration.')
    result.push({anim_type:anim.type,from:f.from,to:f.to,duration,easing:curve})
  }
  return result
}
const safePath = path => typeof path==='string' && /^RP\/ui\/(?:[^/\\:?"*<>|\x00-\x1F]+\/)*[^/\\:?"*<>|\x00-\x1F]+\.jsonc?$/i.test(path) &&
  !path.split('/').some(s=>s.startsWith('.') || s.endsWith('.') || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(s)) &&
  !/^RP\/ui\/_(ui_defs|global_variables)\.jsonc?$/i.test(path)
function prepare(doc,context) {
  const issues=[], {files={}}=context
  if(!doc || !Array.isArray(doc.items) || doc.items.length>4000 || !safePath(doc.path) || doc.kind!=='json') {
    return {issues:[issue('error','path',null,'Use a JSON file under RP/ui and at most 4,000 controls.')]}
  }
  const tree=structure(doc,issues)
  const {groups,names}=tree
  let imported
  if (typeof doc.source==='string') {
    try { imported=decode(doc.source,doc.path,context) }
    catch(e) { issues.push(issue('error','source',null,e.message)) }
  }
  const lib=imported?.lib || catalog(context,doc.path)
  const ns=doc.namespace
  const push=(level,code,id,msg)=>issues.push(issue(level,code,id,msg))
  if (typeof ns!=='string' || !/^[\w-]+$/.test(ns)) push('error','namespace',null,'Choose a namespace containing letters, numbers, underscores or dashes.')
  if (/\.jsonc$/i.test(doc.path)) push(doc.register||doc.mount==='hud'?'error':'warning','jsonc',null,'Export a .json file to register this in Minecraft.')
  if (!imported && builtins.has(doc.path.split('/').pop().slice(0,-5))) push('error','vanilla-file',null,'Use a new file name and mount the panel with a targeted modification.')
  if (!imported && !groups.get(null)?.length) push('error','root',null,'Add a root control.')
  if(doc.mount==='hud' && (doc.path===hudPath || !groups.get(null)?.length)) push('error','mount',null,'Choose a root in a separate file before attaching it to the HUD.')
  const rootByName=new Map((groups.get(null)||[]).map(x=>[x.name||x.id,x]))
  const bound=new Map(), scopes=new Map()
  const scope=item=>{
    if (!item) return lib.globals
    if (!scopes.has(item.id)) {
      const vars=record()
      scopes.set(item.id,vars)
      Object.assign(vars,scope(tree.byId.get(item.parent)),doc.globals||{})
      for (const key of Object.keys(item.extra||{})) if(key[0]==='$') vars[key.replace(/\|default$/,'')]=true
    }
    return scopes.get(item.id)
  }
  if(issues.some(i=>i.severity==='error')) return {issues,tree}
  for (const item of doc.items) {
    const id=item.id, name=item.name||id, original=imported?.entries.get(id)?.item
    const error=(code,msg)=>push('error',code,id,msg)
    const warn=(code,msg)=>push('warning',code,id,msg)
    if ((!original || original.name!==name) && !/^[A-Za-z0-9_-]+$/.test(name)) error('name','Use letters, numbers, underscores or dashes for the control name.')
    if (item.ref && item.ref!==original?.ref && !/^[\w.-]+$/.test(item.ref)) error('inherit','Enter an existing control reference.')
    if(!item.parent && (lib.conflicts.has(ns+'.'+name)||lib.refs.get(ns+'.'+name)?.path && lib.refs.get(ns+'.'+name).path!==doc.path)) warn('conflict','Another UI file also defines this control.')
    if(!original && !item.ref && !types.has(item.type)) error('type','Choose a supported JSON UI control.')
    if (item.readOnly || original?.readOnly) push('info','protected',id,'This control uses an advanced definition. Edit its original code.')
    if(item.ref) {
      const stack=new Set()
      let ref=refKey(item.ref,ns)
      while (ref) {
        if (stack.has(ref)) {
          const shadowsBase=lib.refs.get(ref)?.item?.type && original?.ref===item.ref && stack.size===1
          if(shadowsBase) warn('inherit-base','This overlay may require a lower-priority pack.')
          else error('inherit-cycle','The inherited controls form a loop.')
          break
        }
        stack.add(ref)
        const next=lib.refs.get(ref)
        const local=ref.startsWith(ns+'.')?rootByName.get(ref.slice(ns.length+1)):null
        if (!next && !local) {
          if (!/^(hud|common|common_buttons|common_dialogs|server_form|inventory|start|pause)\./.test(ref)) warn('reference','Check the inherited control in its source file.')
          break
        }
        const parent=local?local.ref:reference(next.key)
        ref=parent?refKey(parent,local?ns:next.namespace):''
      }
    }
    if(item.texture && typeof item.texture==='string' && !/^[($#@]/.test(item.texture)) {
      if (!item.texture.startsWith('textures/') || item.texture.includes('..') || item.texture.includes('\\')) warn('texture-path','Use a Resource Pack texture path.')
      else if(context.files && !['.png','.tga','.jpg',''].some(ext=>own(files,'RP/'+item.texture+ext)) && !/^textures\/ui\/(White|Black|sb_pixel|sb_gem)$/.test(item.texture)) warn('texture','Texture outside this project. Check whether the game provides it.')
    }
    for (const key of ['from','to']) if(item[key] && (!original || item[key]!==original[key]) && !anchors.includes(anchor(item[key]))) error('anchor','Choose one of the nine anchors.')
    for (const key of ['w','h']) {
      const v=item[key]
      if (typeof v==='number' && (!Number.isFinite(v)||v<0) && (!original||v!==original[key])) error('size','Enter a non-negative size.')
      if (typeof v==='string' && /%\d*c[m]?\b/.test(v) && (groups.get(id)||[]).some(n=>typeof n[key]==='string' && /%(?![a-z])/.test(n[key]))) warn('layout-loop','Parent and child sizes may depend on each other.')
    }
    if(item.alpha!=null && (!original||item.alpha!==original.alpha) && (!Number.isFinite(item.alpha)||item.alpha<0||item.alpha>1)) error('alpha','Opacity must be between zero and one.')
    for (const key of ['text','texture','w','h','x','y','color']) if (typeof item[key]==='string' && /^\$[\w.]+$/.test(item[key]) && !own(scope(item),item[key])) warn('variable','This variable may depend on a parent or a vanilla definition.')
    if(item.animation) { try { animationList(item.animation) } catch(e) { error('animation',e.message) } }
    if (item.bindings && !Array.isArray(item.bindings)) {
      if (!equal(item.bindings,original?.bindings)) error('bindings','Use a list of bindings.')
      continue
    }
    const destinations=new Set()
    for(const b of item.bindings||[]) {
      if(!object(b)) { warn('binding','Check the binding definition.');continue }
      const target=b.binding_name_override||b.target_property_name
      if(target && !b.binding_condition) {
        if (destinations.has(target)) warn('binding-duplicate','Several bindings update the same property.')
        destinations.add(target)
      }
      if (target && (!b.binding_type || b.binding_type==='global')) {
        const known=bindingOptions(item.type).find(pair=>pair[0]===b.binding_name)
        if(known && known[1]!==target || !known && /^#(exp_progress|level_number|hud_title_text_string)$/.test(b.binding_name))
          warn('binding-target','Check that the source matches the receiving property.')
      }
      if(b.binding_type==='view') {
        if (!b.source_property_name || !b.target_property_name) warn('binding','Complete the source and target properties.')
        const name=b.source_control_name
        if (name && !names.has(name)) warn('source-control','The source may come from another screen.')
        if (name && names.has(name)) {
          if (!bound.has(id)) bound.set(id,[])
          bound.get(id).push(names.get(name).id)
        }
      }
    }
  }
  const done=new Set(), visiting=new Set()
  const follow=id=>{
    if(done.has(id)) return
    if(visiting.has(id)) { push('error','binding-cycle',id,'Check the circular binding.'); return }
    visiting.add(id)
    for(const other of bound.get(id)||[]) follow(other)
    visiting.delete(id); done.add(id)
  }
  for (const id of bound.keys()) follow(id)
  if (imported && context.files && !builtins.has(doc.id)) {
    let registered=false
    try {registered=read(files[defsPath]).value.ui_defs.includes(doc.path.slice(3))} catch (_) {}
    if(!registered && !doc.register) push('warning','registration',null,'Check the UI definition list before exporting this file.')
  }
  if (imported && issues.length) {
    const sorted=issues.filter(i=>i.id&&tree.byId.get(i.id)?.range).sort((a,b)=>tree.byId.get(a.id).range[0]-tree.byId.get(b.id).range[0])
    let index=0,line=1
    for(const entry of sorted) {
      const start=tree.byId.get(entry.id).range[0]
      while(index<start && index<doc.source.length) if(doc.source[index++]==='\n') line++
      entry.line=line
    }
  }
  return {issues,tree,imported}
}
function validate(doc,context={}) {return prepare(doc,context).issues}


function generate(doc,context={}) {
  const {issues,tree,imported}=prepare(doc,context)
  const files={}, inputs=context.files||{}, origins=new WeakMap()
  const failed=()=>({source:doc?.source||'',files:{},issues})
  if(issues.some(i=>i.severity==='error')) return failed()
  const {groups}=tree, ns=doc.namespace
  const root=Object.assign(record(),imported?.ast.value,{namespace:ns})
  for(const row of imported?.entries.values()||[]) if (!row.item.parent) delete root[row.key]
  const occupied=new Set((groups.get(null)||[]).map(i=>i.name||i.id))
  const serialize = obj => JSON.stringify(obj,null,2)+'\n'
  const build=item=>{
    const original=imported?.entries.get(item.id)
    const old=original?.item
    const data=Object.assign(record(),original?.body.value)
    if (original) origins.set(data,original.body)
    const name=item.name||item.id
    const key=name+(item.ref?'@'+item.ref:'')
    const changed=field=>!old || !equal(item[field],old[field])
    if (old?.readOnly && Object.keys(old).some(k=>!['range','hidden','locked'].includes(k)&&changed(k))) throw Error('Use Code to change an advanced control safely.')
    if (old?.extra) for(const k of Object.keys(old.extra)) if (!own(item.extra||{},k)) delete data[k]
    for(const [k,v] of Object.entries(item.extra||{})) if(!reserved.has(k)) data[k]=v
    for (const [field,native] of Object.entries(fields)) {
      if(!changed(field)) continue
      let v=item[field]
      if (field==='type' && item.ref) continue
      if (field==='color') v=color(v)
      if (field==='from'||field==='to') v=anchor(v)
      if (v===undefined || v===null) delete data[native]
      else data[native]=v
    }
    if (!old && !item.ref) {
      data.anchor_from=anchor(item.from||'top_left')
      data.anchor_to=anchor(item.to||'top_left')
    }
    for(const [key,a,b,def] of [['offset','x','y',0],['size','w','h','100%']]) {
      if ((!old && item[a]==null && item[b]==null) || old && !changed(a)&&!changed(b)) continue
      data[key]=[a,b].map((prop,i)=>!changed(prop)&&vector(data[key])?data[key][i]:(item[prop]??def))
    }
    if (old?.animation && old.animation.type!==item.animation?.type) {
      switch(old.animation.type) {
        case 'alpha': data.alpha=item.alpha??1;break
        case 'offset': data.offset=[item.x,item.y];break
        case 'size': data.size=[item.w,item.h];break
        case 'flip_book': data.uv=item.uv??[0,0];break
      }
    }
    if (item.animation && changed('animation')) {
      const chain=animationList(item.animation)
      // Shared animations may also be referenced outside this document.
      // Editing one instance creates a private chain without rewriting others.
      let base='sb_anim_'+encode(item.id), seq=1
      while(chain.some((_,i)=>own(root,base+'_'+i)||occupied.has(base+'_'+i)))
        base='sb_anim_'+encode(item.id)+'_'+(++seq)
      const next=i=>'@'+ns+'.'+base+'_'+i
      chain.forEach((a,i)=>{
        const anim=base+'_'+i
        if (own(root,anim)||occupied.has(anim)) throw Error('Animation name collision. Rename the element or edit the existing animation.')
        if (i<chain.length-1) a.next=next(i+1)
        root[anim]=a
      })
      data[item.animation.type==='flip_book'?'uv':item.animation.type]=next(0)
      if (item.animation.type==='alpha' && (groups.get(item.id)||[]).length) data.propagate_alpha=true
    }
    const children=groups.get(item.id)
    if (children?.length) {
      if (old?.readOnly && !Array.isArray(original.body.value.controls)) throw Error('This control has a dynamic child list. Use Code to edit it.')
      data.controls=children.map(child=>{
        const [k,v]=build(child)
        const wrapper={[k]:v}
        const prior=imported?.entries.get(child.id)?.wrapper
        if (prior) origins.set(wrapper,prior)
        return wrapper
      })
    } else if (!old?.readOnly && Array.isArray(data.controls)) data.controls=[]
    return [key,data]
  }
  const update=(path,initial,edit)=>{
    const exists=own(inputs,path)
    const text=exists ? inputs[path] : serialize(initial)
    if (typeof text!=='string') throw Error('Open the related JSON UI file before merging '+path)
    const node=read(text), copy=clone(node.value)
    edit(copy)
    if (exists && match(node.value,copy)) return
    files[path]=exists?print(text,node,copy):serialize(copy)
  }
  try {
    const roots=groups.get(null)||[]
    for(const item of roots) {
      const [name,data]=build(item)
      if(own(root,name)) throw Error('A root control would overwrite a different definition.')
      root[name]=data
    }
    const source=imported?print(doc.source,imported.ast,root,origins):serialize(root)
    files[doc.path]=source
    const rpPath=doc.path.slice(3)
    if ((doc.register ?? !imported) || doc.mount==='hud') {
      if (!builtins.has(doc.id)) update(defsPath,{ui_defs:[]},defs=>{
        if (!own(defs,'ui_defs')) defs.ui_defs=[]
        if(!Array.isArray(defs.ui_defs) || !defs.ui_defs.every(x=>typeof x==='string')) throw Error('Repair the UI definition list before registering a file.')
        if (!defs.ui_defs.includes(rpPath)) {
          if (defs.ui_defs.some(p=>p.toLowerCase()===rpPath.toLowerCase())) throw Error('Another UI path differs only by letter case.')
          defs.ui_defs.push(rpPath)
        }
      })
    }
    if (doc.mount==='hud') {
      const name=roots[0].name||roots[0].id
      const instance='sb_mount_'+encode(doc.id), target=ns+'.'+name
      update(hudPath,{namespace:'hud'},hud=>{
        if (hud.namespace!=='hud') throw Error('Check the namespace in hud_screen.json.')
        const key=Object.keys(hud).find(k=>baseName(k)==='root_panel')||'root_panel'
        if (!own(hud,key)) hud[key]={}
        const body=hud[key]
        if (!object(body)) throw Error('Check the existing HUD root panel.')
        if (!own(body,'modifications')) body.modifications=[]
        const mods=body.modifications
        if(!Array.isArray(mods)) throw Error('Expected a HUD modification list.')
        const candidates=[...(Array.isArray(body.controls)?body.controls:[])]
        for(const m of mods) if(m?.array_name==='controls') candidates.push(...(Array.isArray(m.value)?m.value:[m.value]))
        let mounted=false
        for(const row of candidates) if(object(row)) for(const k of Object.keys(row)) {
          if (reference(k)===target) mounted=true
          else if(baseName(k)===instance) throw Error('This HUD instance already links to a different control.')
        }
        if(!mounted) mods.push({array_name:'controls',operation:'insert_front',value:[{[instance+'@'+target]:{}}]})
      })
    }
    if (object(doc.globals) && Object.keys(doc.globals).length) update(globalsPath,{},vars=>{
      for(const [k,v] of Object.entries(doc.globals)) {
        if (!/^\$[\w.]+$/.test(k)) throw Error('Global variable names start with $.')
        put(vars,k,v)
      }
    })
    return {source,files,issues}
  } catch (e) {
    issues.push(issue('error','merge',null,e.message))
    return failed()
  }
}

function preset(name='hud',id=name,lang='en') {
  const translate=value=>globalThis.SBUIStrings?.(value,lang)??value
  id=encode(id).toLowerCase().slice(0,48)
  if(!/^[a-z]/.test(id)) id='ui_'+id
  const title=({hud:'Experience',health:'Health',energy:'Energy · XP',quest:'Quest',score:'Level',information:'Information',notification:'Notice'})[name]||'HUD'
  const items=[], add=(id,type,x,y,w,h,properties={})=>items.push({id,name:id,parent:id==='root'?null:'root',type,x,y,w,h,from:'top_left',to:'top_left',layer:items.length,alpha:1,visible:true,enabled:true,...properties})
  const solid='textures/ui/sb_pixel', gem='textures/ui/sb_gem'
  const fill={texture:solid,extra:{fill:true,keep_ratio:false,bilinear:false}}
  const xp=name==='energy'||name==='hud'
  const side=name==='notification'?'top_middle':name==='quest'?'top_right':'top_left'
  const text=({information:'Explore the village',quest:'Find the ruined gate',notification:'#hud_title_text_string',score:'#level_number'})[name]
  add('root','panel',side==='top_right'?-12:side==='top_middle'?0:12,16,184,42,
      {from:side,to:side,layer:18,animation:{type:'alpha',from:0,to:1,duration:0.45,easing:'out_quad',delay:0,repeat:1}})
  add('back','image',0,0,'100%','100%',{...fill,color:'#13161e',alpha:0.9})
  add('line','image',0,0,3,'100%',{...fill,color:'#ff3344'})
  add('gem','image',10,10,22,22,{texture:gem,extra:{bilinear:false}})
  add('caption','label',39,6,115,13,{text:translate(title),color:'#ffffff',extra:{text_alignment:'left',shadow:true}})
  if (xp) {
    add('track','image',39,25,133,6,{...fill,color:'#4a4b54'})
    add('meter','image',39,25,133,6,{texture:solid,color:'#ff3344',
      extra:{...fill.extra,clip_direction:'left',clip_pixelperfect:false},
      bindings:[{binding_name:'#exp_progress',binding_name_override:'#clip_ratio',binding_type:'global'}]})
    add('level','label',149,6,24,13,{text:'#level_number',color:'#ffe7e6',extra:{text_alignment:'right'},
      bindings:[{binding_name:'#level_number',binding_type:'global'}]})
  } else if (name==='health') {
    add('hearts','custom',39,23,1,1,{ref:'hud.heart_renderer'})
  } else {
    const value=text?.startsWith('#') ? text : translate(text||'Welcome')
    add('detail','label',39,22,137,13,{text:value,color:'#ffd2d4',extra:{text_alignment:'left'},
      ...(value[0]==='#'?{bindings:[{binding_name:value,binding_type:'global'}]}:{})})
    if(name==='notification') items[0].bindings=[{binding_name:'#hud_title_text_string',binding_type:'global'},
      {binding_type:'view',source_property_name:"(not (#hud_title_text_string = ''))",target_property_name:'#visible'}]
  }
  return {version:1,kind:'json',id,name:id,path:ui+id+'.json',namespace:'sb_'+id,width:640,height:360,items,mount:'hud',register:true}
}
globalThis.SBJsonUI={parse,validate,generate,preset,anchors,bindingOptions,bind}
})()
