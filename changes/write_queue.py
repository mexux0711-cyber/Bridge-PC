"""Protect editor saves in the pinned bridge. bundle on both platforms."""


def patch(name, source):
    if name != 'main-eeb31a7b.js':
        return source

    def replace(old, new):
        nonlocal source
        if source.count(old) != 1:
            raise ValueError('Review upstream file writer anchor: ' + old[:75])
        source = source.replace(old, new)

    # Project and app file systems may both write to the same backing file.
    # Reserve a slot synchronously, before awaiting native handle comparisons.
    replace('class ae extends T{constructor(t){super();c(this,"_baseDirectory");c(this,"savingQueue",new Map)',
            'const superiorWrites=new Map;class ae extends T{constructor(t){super();c(this,"_baseDirectory");c(this,"savingQueue",superiorWrites)')
    replace('async write(t,i){this.savingQueue.has(t.name)||this.savingQueue.set(t.name,{currentSaveID:0,lastSaveID:0});'
            'const n=this.savingQueue.get(t.name),a=n.lastSaveID;for(n.lastSaveID++;n.currentSaveID!==a;)'
            'await new Promise(o=>setTimeout(o,1));const r=await t.createWritable({keepExistingData:!1});'
            'await r.write(i),await r.close(),n.currentSaveID++,n.currentSaveID===n.lastSaveID&&this.savingQueue.delete(t.name)}',
            '''async write(t,i){
 const key=t.isVirtual?'local:'+t.idbKey:'file:'+t.name.normalize('NFC').toLowerCase();
 const queue=this.savingQueue.get(key)||new Set, prior=[...queue];
 let release,writer;
 const slot={handle:t,done:new Promise(resolve=>release=resolve)};
 queue.add(slot);this.savingQueue.set(key,queue);
 try{
  for(const entry of prior){
   if(!t.isVirtual&&t!==entry.handle&&t.isSameEntry){
    try{if(!await t.isSameEntry(entry.handle))continue}catch{}
   }
   await entry.done;
  }
  writer=await t.createWritable({keepExistingData:false});
  await writer.write(i);
  await writer.close();
 }catch(error){
  try{await writer?.abort?.()}catch{}
  throw error;
 }finally{
  queue.delete(slot);
  if(!queue.size)this.savingQueue.delete(key);
  release();
 }
}''')
    replace('async save(){this.isSaving||(this.isSaving=!0,await this._save(),this.isSaving=!1)}',
            'async save(){if(this.isSaving)return;this.isSaving=true;try{await this._save()}finally{this.isSaving=false}}')

    # The virtual writer used to include bytes outside typed-array views,
    # expand each byte into a JS array, and truncate the tail on a seek.
    replace('return e.position&&await this.seek(e.position),await this.write(e.data)',
            'return e.position!=null&&await this.seek(e.position),await this.write(e.data)')
    replace('else ArrayBuffer.isView(e)?t=new Uint8Array(e.buffer):t=new Uint8Array(e);'
            'this.tmpData=new Uint8Array([...this.tmpData.slice(0,this.cursorOffset),...t]),this.cursorOffset=this.tmpData.length}'
            'async seek(e){this.cursorOffset=Math.floor(e)}async truncate(e){this.tmpData=this.tmpData.slice(0,e),this.cursorOffset>e&&(this.cursorOffset=e)}'
            'async close(){await this.fileHandle[_a](this.tmpData)}',
            '''else t=ArrayBuffer.isView(e)?new Uint8Array(e.buffer,e.byteOffset,e.byteLength):new Uint8Array(e);
 const end=this.cursorOffset+t.byteLength;
 if(end>this.tmpData.length){
  if(end>this.tmpData.buffer.byteLength){
   const storage=new Uint8Array(Math.max(end,this.tmpData.length*2));
   storage.set(this.tmpData);
   this.tmpData=storage.subarray(0,end);
  }else this.tmpData=new Uint8Array(this.tmpData.buffer,0,end);
 }
 this.tmpData.set(t,this.cursorOffset);
 this.cursorOffset=end;
}
async seek(e){
 if(!Number.isSafeInteger(e)||e<0)throw new RangeError("Invalid write position");
 this.cursorOffset=e;
}
async truncate(e){
 if(!Number.isSafeInteger(e)||e<0)throw new RangeError("Invalid write length");
 const bytes=new Uint8Array(e);
 bytes.set(this.tmpData.subarray(0,e));
 this.tmpData=bytes;this.cursorOffset=Math.min(e,this.cursorOffset);
}
async close(){await this.fileHandle[_a](this.tmpData.length===this.tmpData.buffer.byteLength?this.tmpData:this.tmpData.slice())}''')
    return source
