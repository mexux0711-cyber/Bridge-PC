"""Guard the pinned project archive reader and both project backup entry points."""

GUARDS = r"""
function superiorPortableError(path){
 const label=globalThis.BridgeLocale.text("Ruta no válida");
 throw Error(label+" · .brproject · "+String(path).slice(0,240));
}
function superiorPortableNames(paths){
 const seen=new Map();
 for(const name of paths){
  if(typeof name!=="string"||!name)superiorPortableError(name);
  const dir=name.endsWith("/");
  const parts=(dir?name.slice(0,-1):name).split("/");
  let path="";
  for(let i=0;i<parts.length;i++){
   const component=parts[i];
   if(!component||component==="."||component===".."||component.length>255||
      /[\\:*?"<>|\x00-\x1f]|[. ]$/.test(component)||
      /^(?:con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/i.test(component)||
      /^(?:__proto__|prototype|constructor)$/i.test(component))
    superiorPortableError(name);
   path+=(i?"/":"")+component;
   const folder=dir||i<parts.length-1;
   const key=path.normalize("NFC").toUpperCase();
   const prev=seen.get(key);
   if(prev&&(!folder||!prev.folder||prev.path!==path))superiorPortableError(name);
   if(!prev)seen.set(key,{path,folder});
  }
 }
}
function superiorPortableCheck(bytes,entries){
 // Validate the names the streaming reader will actually write before opening
 // any output handle. A map of decompressed files would lose duplicate names.
 superiorPortableNames(entries.map(entry=>entry.name));
 // Check the ZIP directory too. Local headers and directory records can differ.
 const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 const u16=p=>view.getUint16(p,true),u32=p=>view.getUint32(p,true);
 const bad=()=>superiorPortableError("ZIP");
 let end=bytes.length-22;
 const last=Math.max(0,end-65535);
 while(end>=last&&(u32(end)!==0x06054b50||end+22+u16(end+20)!==bytes.length))end--;
 if(end<last)bad();
 const count=u16(end+10);
 if(count===65535&&entries.length>=65535)return; // ZIP64 still uses the validated local names.
 let position=u32(end+16);
 if(count!==entries.length||position+u32(end+12)!==end)bad();
 const names=new Set(entries.map(item=>item.name));
 const utf8=new TextDecoder("utf-8",{fatal:true});
 for(let i=0;i<count;i++){
  if(position+46>end||u32(position)!==0x02014b50)bad();
  const start=position+46,length=u16(position+28),offset=u32(position+42);
  if(start+length>end||offset+30>position||u32(offset)!==0x04034b50||u16(offset+26)!==length)bad();
  const raw=bytes.subarray(start,start+length);
  if(raw.some((b,k)=>b!==bytes[offset+30+k]))bad();
  if((u16(position+8)&0x0800)||raw.every(b=>b<128)){
   let name;
   try{name=utf8.decode(raw)}catch{bad()}
   if(!names.has(name))bad();
  }
  position=start+length+u16(position+30)+u16(position+32);
 }
 if(position!==end)bad();
}
"""


def patch(source):
    def replace(old, new):
        nonlocal source
        if source.count(old) != 1:
            raise ValueError(f'Check the pinned project archive hook: {old[:65]}')
        source = source.replace(old, new)

    # Both .brproject exports skip the build tree. Do not change pack, world,
    # generic directory or extension exports.
    replace('class rn{constructor(e){this.handle=e}async package(e,cards){',
            GUARDS+'class rn{constructor(e){this.handle=e}async package(e,cards,portable=false){')
    replace('new rn(project.baseDirectory).package(new Set(["builds"]),cards)',
            'new rn(project.baseDirectory).package(new Set(["builds"]),cards,true)')
    replace('new rn(e.project.baseDirectory).package(new Set(["builds"]))',
            'new rn(e.project.baseDirectory).package(new Set(["builds"]),undefined,true)')
    replace('let t={};return await dt(this.handle,async(i,n)=>{const a=await i.getFile();t[n]=',
            'let t=portable?Object.create(null):{};return await dt(this.handle,async(i,n)=>{'
            'const a=await i.getFile();if(portable&&Object.hasOwn(t,n))superiorPortableError(n);t[n]=')
    replace('new Promise((i,n)=>Ro(t,{level:6}', 'portable&&superiorPortableNames(Object.keys(t)),'
            'new Promise((i,n)=>Ro(t,{level:6}')

    # Streaming unzip is shared by other paths. Enable the preflight only on
    # .brproject and on .zip files which the importer recognizes as projects.
    replace('class Zt extends Aw{async unzip(e){', 'class Zt extends Aw{async unzip(e,portable=false){')
    replace('u.createTask(t.taskManager),await u.unzip(h)}let a="import";',
            'u.createTask(t.taskManager),await u.unzip(h,true)}let a="import";')
    replace('await a.unzip(o),await i.fileExists("import/config.json")',
            'await a.unzip(o,"detect"),await i.fileExists("import/config.json")')
    parse='for(let S=0;S<f.length;S++)m.push(f[S],S==f.length-1);'
    replace(parse+'let w=0,g=[];', 'try{'+parse+
            'if(portable===true||portable==="detect"&&h.some(v=>v.name==="config.json"||'
            'v.name.startsWith("projects/")))superiorPortableCheck(e,h)'
            '}catch(error){this.task?.complete();p(error);return}let w=0,g=[];')
    return source
