// Offline regression suite for Live Sync. No access to installed packs.
const assert=require('node:assert/strict');
const live=require(process.argv[2]?require('node:path').resolve(process.argv[2],'live-sync.js'):'../app/assets/live-sync.js');
const id=n=>'14351ffb-b861-4fee-be73-313423ca071'+n;
const bytes=s=>new TextEncoder().encode(typeof s==='string'?s:JSON.stringify(s));
const json=bytes=>JSON.parse(new TextDecoder().decode(bytes));
function fixture(v3=false){
 const v=v3?'1.2.3':[1,2,3];
 const bp={format_version:v3?3:2,header:{uuid:id(1),version:v},modules:[{uuid:id(2),type:'data',version:v},{uuid:id(3),type:'script',entry:'scripts/main.js',version:v}],
  dependencies:[{uuid:id(4),version:v},{module_name:'@minecraft/server',version:'2.0.0'}]};
 const rp={format_version:v3?3:2,header:{uuid:id(4),version:v},modules:[{uuid:id(5),type:'resources',version:v}]};
 return new Map([['BP/manifest.json',bytes(bp)],['RP/manifest.json',bytes(rp)],
 ['BP/scripts/main.js',bytes('print(5)')],['BP/entities/owl.json',bytes('{}')],['RP/textures/owl.png',bytes('test')],
 ['BP/scripts/x.ts',bytes('raw')],['RP/.bridge/notes.json',bytes('private')],['BP/node_modules/mod.json',bytes('private')]]);
}
function target(){
 const disk=new Map(),writes=[];
 return {disk,writes,
  scan:async()=>[...disk].filter(([p])=>p.endsWith('/manifest.json')).map(([p,b])=>({path:p.slice(0,-14),manifest:json(b)})),
  read:async(_,p)=>disk.get(p)??null,
  async write(_,path,expected,data){
   assert.equal(await live.sha(disk.get(path)),expected);
   assert.match(path,/^(?:development_)?(?:behavior|resource)_packs\//);
   if(this.fail===path)throw Error('permission');
   writes.push(path);if(data===null)disk.delete(path);else disk.set(path,data);
  }};
}
const journal=()=>({begin(row){this.pending=row},abort(){this.aborted=true},commit(row,prior){this.prior=prior;this.last=row}});
const make=(io,f,prior=null)=>live.preview(io,'sandbox',f,prior);
const commit=(io,p,j=journal())=>live.apply(io,p,j).then(()=>j);
async function tests(){
 const f=fixture();
 assert.equal(live.output(f).files.size,5);
 for(const k of ['BP/../bad.js','RP/db\\x.json','BP/entities/CON.json','RP/..','BP/C:/files/x.json','worlds/evil.txt','BP/foo//bar.json']){
  assert.throws(()=>live.gameFile(k),/unsafe/);
 }
 for(const k of ['BP/.env','BP/package.json','BP/node_modules/x/x.json','BP/scripts/a.ts','BP/scripts/a.js.map','BP/scripts/a.exe','RP/builds/nodes.json','BP/bridge-mobile-cards.json'])assert.equal(live.gameFile(k),false);
 for(const k of ['RP/sounds/a.ogg','BP/entities/bird.json','RP/animations/owl.json','RP/texts/en_US.lang','BP/recipes/stone.json','RP/particles/x.json','BP/functions/a.mcfunction','RP/models/a.json','RP/ui/hud_screen.json'])assert.ok(live.gameFile(k));
 const collision=new Map(f);collision.set('RP/Textures/Owl.png',bytes('x'));
 assert.throws(()=>live.output(collision),/unsafe/);
 for(const v3 of [false,true]){
  const source=fixture(v3);
  const out=live.deploy(source,{[id(4)]:[3,4,0]},'2.4.5');
  const bp=json(out.files.get('BP/manifest.json')),rp=json(out.files.get('RP/manifest.json'));
  assert.deepEqual(bp.header.version,v3?'2.4.6':[2,4,6]);
  assert.deepEqual(rp.header.version,v3?'3.4.1':[3,4,1]);
  assert.deepEqual(bp.modules[1].version,bp.header.version);
  assert.deepEqual(bp.dependencies[0].version,rp.header.version);
  assert.equal(bp.dependencies[1].version,'2.0.0');assert.deepEqual(source,fixture(v3));
  assert.throws(()=>live.deploy(source,{},'65535.65535.65535'),/version/);
 }
 const io=target(),first=await make(io,f);
 assert.equal(first.changes.length,5);assert.equal(io.disk.size,0);
 const a=await commit(io,first);
 assert.equal(io.disk.size,5);assert.ok(io.writes.at(-1).endsWith('manifest.json'));
 const bp=first.destinations.BP.path,rp=first.destinations.RP.path,script=bp+'/scripts/main.js';
 const scriptFile='BP/scripts/main.js',start=new Map(io.disk);
 assert.equal((await make(io,f,a.prior)).changes.length,0);
 const newer=new Map(f);newer.set(scriptFile,bytes('print(42)'));
 const hot=await make(io,newer,a.prior);
 assert.deepEqual(hot.changes.map(x=>x.path),[script]);
 assert.equal(live.reload([script]).command,'/reload');
 assert.equal(live.reload([rp+'/textures/owl.png'],'1.26.70').command,'/reload all');
 assert.equal(live.reload(['resource_packs/foo/models/m.json'],'1.21.130').command,null);
 await assert.rejects(live.apply(io,hot,journal(),()=>false),/changed/);
 const b=await commit(io,hot);
 const other=bytes({...json(f.get('BP/manifest.json')),header:{uuid:id(8),version:[1,0,0]}});
 io.disk.set(bp+'/manifest.json',other);
 await assert.rejects(live.restore(io,b.last),/conflict/);
 assert.deepEqual(io.disk.get(script),bytes('print(42)'));
 io.disk.set(bp+'/manifest.json',start.get(bp+'/manifest.json'));
 await live.restore(io,b.last);assert.deepEqual(io.disk,start);
 const renamed=new Map(f);renamed.delete('BP/entities/owl.json');renamed.set('BP/entities/owl2.json',bytes('{}'));
 const moves=await make(io,renamed,a.prior);
 assert.deepEqual(moves.changes.map(c=>c.data===null),[false,true]);
 io.fail=bp+'/entities/owl.json';
 const interrupted=journal();
 await assert.rejects(commit(io,moves,interrupted),/permission/);assert.ok(interrupted.aborted);assert.deepEqual(io.disk,start);
 io.fail=null;
 const c=await commit(io,moves);await live.restore(io,c.last);assert.deepEqual(io.disk,start);
 io.disk.set(script,bytes('external'));
 await assert.rejects(commit(io,hot),/conflict/);await assert.rejects(make(io,f,a.prior),/conflict/);
 io.disk.set(script,start.get(script));
 io.disk.set('behavior_packs/duplicate/manifest.json',f.get('BP/manifest.json'));
 await assert.rejects(make(io,f),/duplicate/);
 io.disk.delete('behavior_packs/duplicate/manifest.json');
 io.disk.set('minecraftWorlds/test/behavior_packs/old/manifest.json',f.get('BP/manifest.json'));
 const worlds=await make(io,f,a.prior);assert.equal(worlds.worlds.length,1);assert.equal(worlds.changes.length,0);
 const global=target(),g='behavior_packs/installed';
 global.disk.set(g+'/manifest.json',f.get('BP/manifest.json'));
 global.disk.set(g+'/entities/owl.json',bytes('original'));
 global.disk.set(g+'/texts/unknown.lang',bytes('unmanaged'));
 const existing=await make(global,f);
 assert.equal(existing.destinations.BP.path,g);
 const adopted=await commit(global,existing);
 const move=await make(global,renamed,adopted.prior);
 assert.ok(!move.changes.some(c=>c.data===null));
 await live.restore(global,adopted.last);
 assert.deepEqual(global.disk.get(g+'/entities/owl.json'),bytes('original'));
 assert.equal(global.disk.size,3);
 const v=json(f.get('BP/manifest.json'));v.header.version=[9,1,0];global.disk.set(g+'/manifest.json',bytes(v));
 await assert.rejects(make(global,f),/version/);
 const blocked=target();blocked.scan=async()=>{throw Error('permission')};
 await assert.rejects(make(blocked,f),/permission/);assert.equal(blocked.writes.length,0);
 console.log('Live Sync: UUID adoption, world isolation, deploy V2/V3, conflicts, renames, rollback, reload and recovery passed');
 for(const size of [20,250,2000]){
  const bench=target(),source=new Map(f);
  for(let i=0;i<size;i++)source.set('BP/blocks/block'+i+'.json',bytes({i}));
  const begin=performance.now(),j=await commit(bench,await make(bench,source));
  const complete=performance.now();source.set(scriptFile,bytes('print(6)'));
  const p=await make(bench,source,j.prior);await commit(bench,p);
  assert.equal(p.changes.length,1);
  console.log(JSON.stringify({files:size+5,initialMs:+(complete-begin).toFixed(2),repeatMs:+(performance.now()-complete).toFixed(2),incrementalWrites:1}));
 }
}
tests().catch(e=>{console.error(e);process.exitCode=1});
