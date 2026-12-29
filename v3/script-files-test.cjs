'use strict';
const assert=require('node:assert/strict');
require('../app/assets/script-detect.js');
const F=require('../app/assets/script-files.js');

const api='import {world} from "@minecraft/server";';
const helper='export function twice(n:number){return 2*n}';
const command='export default defineCommand(({name,template})=>{name("hi");template(()=>["say hi"]);});';
const file=(path,text=api)=>({path,text});
const context=(files=[],extra={})=>({bp:'BP',roots:['BP','RP'],files:new Map(files),...extra});
let cases=0;
function plan(items,ctx=context(),folder) {
 const before=JSON.stringify([items,[...ctx.files]]);
 const rows=F.plan(items,ctx,folder);
 const result=F.evaluate(rows,ctx);
 assert.equal(JSON.stringify([items,[...ctx.files]]),before,'Planning must not mutate inputs');
 cases++;
 return {...result,rows,ctx};
}
function success(input,expected) {
 assert.deepEqual(input.issues,[]);
 assert.deepEqual(input.warnings,[]);
 assert.deepEqual(input.changes.map(c=>c.path),expected);
}
function blocked(input,code) {
 assert(input.issues.some(i=>i.code===code),JSON.stringify(input.issues));
 assert.deepEqual(input.changes,[],'A conflict must prevent partial imports');
}

const main=api+'\r\nimport {twice} from "./lib/math.js";\r\n';
const modules=[file('main.js',main),file('math.ts',helper)];
const pair=plan(modules);
success(pair,['BP/scripts/main.js','BP/scripts/lib/math.ts']);
assert.deepEqual(pair.changes.map(c=>c.text),[main,helper]);
assert.equal(pair.rows[1].reason,'reference');
pair.rows[1].dest='BP/scripts/moved/math.ts';
blocked(F.evaluate(pair.rows,pair.ctx),'relative');
pair.rows[1].skip=true;
assert.equal(F.evaluate(pair.rows,pair.ctx).warnings[0].code,'missing');
const nested=[file('kit/main.ts',main),file('kit/lib/math.ts','export * from "./more/calc.js";'),
              file('kit/lib/more/calc.ts',helper)];
success(plan(nested),['BP/scripts/kit/main.ts','BP/scripts/kit/lib/math.ts','BP/scripts/kit/lib/more/calc.ts']);
success(plan([file('scripts/main.js',main),file('scripts/lib/math.ts',helper)]),
 ['BP/scripts/main.js','BP/scripts/lib/math.ts']);
success(plan([file('BP/scripts/main.js',main),file('BP/scripts/lib/math.ts',helper)]),
 ['BP/scripts/main.js','BP/scripts/lib/math.ts']);
success(plan([file('RP/models/bird.ts','import {createCollection} from "@bridge/generate"; export default createCollection();')]),
 ['RP/models/bird.ts']);
const chosen=plan([file('empty.ts',''),file('custom.js',command)],context(),'BP/scripts/tools');
success(chosen,['BP/scripts/tools/empty.ts','BP/scripts/tools/custom.js']);
assert(chosen.rows.every(row=>!row.ambiguous && row.reason==='folder'));
success(plan([file('x.js',command),file('play.mcfunction','say hello'),file('runtime.js')]),
 ['BP/commands/x.js','BP/functions/play.mcfunction','BP/scripts/runtime.js']);
for (const prefix of ['commands','BP/commands']) {
 const misplaced=plan([file(prefix+'/sub/main.js'),file(prefix+'/lib/util.ts',helper),file(prefix+'/chat.js',command)]);
 success(misplaced,['BP/scripts/sub/main.js','BP/scripts/lib/util.ts','BP/commands/chat.js']);
 assert.deepEqual(misplaced.rows.map(r=>r.ambiguous),[true,true,false]);
 const explicit=plan([file(prefix+'/sub/main.js')],context(),'BP/commands');
 success(explicit,['BP/commands/sub/main.js']);
 assert.equal(explicit.rows[0].ambiguous,false);
}
success(plan([file('scripts/molang/pass.ts','export default ast=>ast')],context(),'BP/scripts/molang'),
 ['BP/scripts/molang/pass.ts']);
const chain=plan([file('b.js','export const z=0;'),file('a.js','export * from "./b.js"'),file('main.js','import "./lib/a.js"')]);
success(chain,['BP/scripts/lib/b.js','BP/scripts/lib/a.js','BP/scripts/main.js']);
const cycle=plan([file('a.js','import "./b.js"'),file('b.js','import "./a.js"')]);
success(cycle,['BP/scripts/a.js','BP/scripts/b.js']);
const mixed=plan([file('commands/mixed.js',api+command)]);
success(mixed,['BP/scripts/mixed.js']);
assert.equal(mixed.rows[0].ambiguous,true);
const protectedCommand=plan([file('main.js','import "./lib/x.js"'),file('x.js',command)]);
assert.equal(protectedCommand.rows[1].dest,'BP/commands/x.js');
blocked(protectedCommand,'relative');
for(const ctx of [context([],{manifest:{modules:[{type:'script',entry:'commands/start.js'}]}}),
                  context([['BP/scripts/use.js','import "../commands/start.js"']])]){
 const result=plan([file('start.js')],ctx);
 success(result,['BP/scripts/start.js']);
 assert.equal(result.rows[0].ambiguous,true);
}
const fromProject=plan([file('math.ts',helper)],context([['BP/scripts/main.js',main]]));
success(fromProject,['BP/scripts/lib/math.ts']);
assert.equal(fromProject.rows[0].reason,'reference');
const fromEntry=plan([file('init.ts')],context([],{
 manifest:{format_version:3,modules:[{type:'script',entry:'scripts/boot/init.js'}]}
}));
success(fromEntry,['BP/scripts/boot/init.ts']);
assert.equal(fromEntry.rows[0].reason,'manifest');
const custom={packs:{behaviorPack:'./addons/behavior'}};
success(plan([file('m.ts')],context([],{config:custom,bp:'addons/behavior',roots:['addons/behavior']})),
 ['addons/behavior/scripts/m.ts']);
success(plan([file('BP/scripts/lib/m.ts')],context([],{config:custom,bp:'addons/behavior',roots:['addons/behavior']})),
 ['addons/behavior/scripts/lib/m.ts']);

// Preserve source directories when file names repeat. Deduplicate exact
// repeats, and require review if the destination already has different data.
success(plan([file('a/x.ts'),file('b/x.ts')]),['BP/scripts/a/x.ts','BP/scripts/b/x.ts']);
const same=plan([file('same.js'),file('same.js')]);
success(same,['BP/scripts/same.js']);
assert.equal(same.rows[1].state,'same');
const sameDisk=plan([file('main.js')],context([['BP/scripts/main.js',api]]));
success(sameDisk,[]);
assert.equal(sameDisk.rows[0].state,'same');
const replace=plan([file('main.js')],context([['BP/scripts/main.js','previous']]));
assert.deepEqual(replace.replace,['BP/scripts/main.js']);
assert.equal(replace.rows[0].state,'replace');
blocked(plan([file('dup.ts'),file('dup.ts','other')]),'conflict');
blocked(plan([file('one.js'),file('A.ts'),file('a.ts')]),'conflict');
blocked(plan([file('café.js'),file('cafe\u0301.js')]),'conflict');
blocked(plan([file('a.ts')],context([['BP/scripts/A.ts',api]])),'conflict');
blocked(plan([file('a.ts'),file('a.js')]),'conflict');
blocked(plan([file('a.ts')],context([['BP/scripts/A.js',api]])),'conflict');
blocked(plan([file('a.JS')],context([['BP/scripts/a.ts',api]])),'conflict');
blocked(plan([file('Lib/x.ts')],context([],{dirs:new Set(['BP/scripts/lib'])})),'conflict');
blocked(plan([file('folder/x.ts')],context([['BP/scripts/folder','file']])),'conflict');
blocked(plan([file('x.ts')],context(),'builds/dist'),'unsafe');
for (const bad of ['../p.js','C:/p.js','dir/../p.js','a\\b.js','NUL.js','x/.bridge/file.js','x//p.js'])
 assert.throws(()=>plan([file(bad)]),{code:'unsafe'});
assert.equal(F.isPack([file('addon/BP/manifest.json','{}')]),true);
assert.equal(F.isPack([file('config.json','{}')]),true);
assert.equal(F.isPack(nested),false);

// A browser File and a directory handle have different path conventions.
function browserFile(name,data,relative='') {
 const bytes=typeof data==='string'?new TextEncoder().encode(data):data;
 return {name,webkitRelativePath:relative,size:bytes.length,arrayBuffer:async()=>bytes.buffer};
}
function directory(name,...items) {
 return {kind:'directory',name,async *values(){yield* items}};
}
async function collect() {
 const root=directory('scripts',browserFile('main.js',main),
  directory('lib',{kind:'file',name:'math.ts',getFile:async()=>browserFile('math.ts',helper)}));
 const imported=await F.collect([root]);
 success(plan(imported),['BP/scripts/main.js','BP/scripts/lib/math.ts']);
 const utf8=await F.collect([browserFile('x.ts','\ufeff'+api,'kit/dir/x.ts')]);
 assert.equal(utf8[0].path,'kit/dir/x.ts');
 assert.equal(utf8[0].text,'\ufeff'+api);
 await assert.rejects(F.collect([browserFile('bad.ts',Uint8Array.of(255))]),{code:'unreadable'});
 await assert.rejects(F.collect([browserFile('x.js','\u0000')]),{code:'unreadable'});
 await assert.rejects(F.collect([{name:'huge.js',size:F.limit.one+1}]),{code:'limit'});
 await assert.rejects(F.collect([browserFile('safe.js',api),browserFile('unsafe.ts',api,'../other.ts')]),{code:'unsafe'});
 await assert.rejects(F.collect([{...browserFile('changed.ts','abc'),size:4}]),{code:'changed'});
 console.log(cases+' script import plans passed, plus folder handles, UTF-8, unchanged inputs and safe read failures.');
}
collect().catch(error=>{console.error(error);process.exitCode=1});
