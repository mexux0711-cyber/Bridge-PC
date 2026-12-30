// Test the writer in a prepared editor, extracted APK or Windows distribution.
// node quality/write-queue.cjs [path/to/main-eeb31a7b.js] [--measure]
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const source=readFileSync(process.argv.slice(2).find(a=>a!=='--measure')||'app/assets/assets/main-eeb31a7b.js','utf8');
function between(start,end,from=0){
 const a=source.indexOf(start,from), b=source.indexOf(end,a);
 assert.ok(a>=0&&a<b,'Missing writer anchor '+start);
 return source.slice(a,b);
}
const virtual=between('const kc=new TextEncoder','function Sa(s)');
const {Pc,_a}=new Function('c',virtual+';return {Pc,_a}')((o,k,v)=>o[k]=v);
const writer=between('async write(t,i){','async readJSON(t)',source.indexOf('class ae extends T'));
const save=between('async save(){','async saveAs()',source.indexOf('class L extends Mt'));
const makeFs=new Function('queue','return {savingQueue:queue,'+writer+'}');
const makeTab=new Function('return {isSaving:false,'+save+'}');
const deadline=async promise=>{
 let timer;
 try{return await Promise.race([promise,new Promise((_,reject)=>{
  timer=setTimeout(()=>reject(Error('Save did not finish after an earlier failure')),1800);
 })])}finally{clearTimeout(timer)}
};

// Compare the old and new implementations in separate Node processes.
// Excludes WebView, IndexedDB and any native disk access from the timed loop.
async function measure(){
 const part=new Uint8Array(128*1024);
 const stream=new Pc({[_a]:data=>{
  assert.equal(data.length,part.length*16);
  for(let i=0;i<16;i++)assert.equal(data[i*part.length],i);
 }});
 const started=performance.now(), cpu=process.cpuUsage();
 for(let i=0;i<16;i++){
  part.fill(i);
  await stream.write(part);
 }
 await stream.close();
 const elapsed=performance.now()-started, usage=process.cpuUsage(cpu);
 console.log(JSON.stringify({node:process.version,bytes:part.length*16,elapsedMs:+elapsed.toFixed(2),
  cpuMs:(usage.user+usage.system)/1000,processPeakKiB:process.resourceUsage().maxRSS}));
}

async function bytes(){
 const input=Uint8Array.from([99,1,2,3,99]);
 let disk;
 const stream=new Pc({[_a]:data=>disk=data});
 await stream.write(input.subarray(1,4));
 await stream.close();
 assert.deepEqual([...disk],[1,2,3],'Bytes outside a view entered the file');
 const chunks=new Pc({[_a]:data=>disk=data});
 await chunks.write(input.subarray(1,4));
 await chunks.write({type:'write',position:0,data:new DataView(input.buffer,2,1)});
 await chunks.seek(5);
 await chunks.write(new Uint8Array([9]));
 await chunks.truncate(7);
 await chunks.truncate(6);
 await chunks.close();
 assert.deepEqual([...disk],[2,2,3,0,0,9]);
 await assert.rejects(chunks.seek(-1),RangeError);
 const large=new Pc({[_a]:data=>disk=data});
 const part=new Uint8Array(65536);
 for(let i=0;i<65;i++){
  part.fill(i);
  await large.write(part);
 }
 await large.close();
 assert.equal(disk.length,65*65536);
 assert.equal(disk.buffer.byteLength,disk.length);
 for(let i=0;i<65;i++)assert.equal(disk[65536*i+65535],i);
}

async function saves(){
 const queue=new Map(),app=makeFs(queue),project=makeFs(queue);
 for(const stage of ['open','write','close']){
  let aborted=0;
  const seen=[];
  function handle(fail){
   return {name:'manifest.json',isVirtual:true,idbKey:'BP/manifest.json',async createWritable(){
    if(fail&&stage==='open')throw Error(stage);
    return {
     async write(value){if(fail&&stage==='write')throw Error(stage);seen.push(value)},
     async close(){if(fail&&stage==='close')throw Error(stage)},
     async abort(){aborted++;throw Error('Secondary error')}
    };
   }};
  }
  await deadline(Promise.all([
   assert.rejects(app.write(handle(true),'first'),{message:stage}),
   ...Array.from({length:30},(_,i)=>project.write(handle(false),i))
  ]));
  assert.deepEqual(seen.slice(-30),Array.from({length:30},(_,i)=>i));
  assert.equal(aborted,stage==='open'?0:1);
  assert.equal(queue.size,0);
 }
 const seen=[];
 let resume;
 const pause=new Promise(resolve=>resume=resolve);
 function native(path){
  return {name:'manifest.json',path,async isSameEntry(other){return path===other.path},
   async createWritable(){return {
    async write(value){if(value==='first')await pause;seen.push(value)},
    async close(){}
   }}};
 }
 const first=app.write(native('BP'),'first');
 const second=project.write(native('BP'),'second');
 try{
  await deadline(app.write(native('RP'),'other'));
  assert.deepEqual(seen,['other']);
 }finally{resume()}
 await deadline(Promise.all([first,second]));
 assert.deepEqual(seen,['other','first','second']);
 assert.equal(queue.size,0);
 const tab=makeTab();
 tab._save=async()=>{throw Error('quota')};
 await assert.rejects(tab.save(),/quota/);
 assert.equal(tab.isSaving,false);
 tab._save=async()=>seen.push('retried');
 await tab.save();
 assert.equal(seen.at(-1),'retried');
}
(async()=>{
 if(process.argv.includes('--measure'))return measure();
 await bytes();
 await saves();
 assert.ok(source.includes('c(this,"savingQueue",superiorWrites)'));
 console.log('PASS: byte views, 65 chunks, positioned writes, failure cleanup, alias ordering, parallel packs, tab retry');
})().catch(error=>{console.error(error);process.exitCode=1});
