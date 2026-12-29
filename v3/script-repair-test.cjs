'use strict';
const assert = require('node:assert/strict');
require('../app/assets/script-detect.js');
require('../app/assets/script-repair.js');

const main='BP/commands/main.js', helper='BP/commands/lib/math.ts';
const target='BP/scripts/main.js', moved='BP/scripts/lib/math.ts';
const pack='BP/manifest.json', outside='BP/scripts/consumer.ts';
const api='import { world } from "@minecraft/server";\r\n';
const dash='export default defineCommand(({ name, template, schema }) => { name("hi"); schema([]); template(() => {}) })';
const raw='\ufeff{\r\n'+
 ' // "entry": "commands/main.js"\r\n'+
 ' "format_version":3, "metadata":{"entry":"commands/main.js"},\r\n'+
 ' "modules":[{"type":"data"},{"type":"script",/* hello */"entry" : "./commands/main.js",},],\r\n'+
 ' "settings":[{"type":"label","text":"commands/main.js"}],\r\n'+
 ' "dependencies":[{"module_name":"@minecraft/server","version":"2.12.0"}],\r\n'+
 '}\r\n';
const script=api+
 'import { add } from "./lib/math.js";\r\n'+
 'export * from "../scripts/local.js";\r\n'+
 'const msg = "import \'./lib/math.js\'"; // require("./lib/math.js")\r\n'+
 'globalThis.__movedModuleExecuted=true;\r\n';
const util='import "../main.js"; export function add(x:number){return x+1}';
const user='import "../commands/main.js"; import type { Item } from "../commands/lib/math";';
const base = new Map([
 [pack,raw], [main,script], [helper,util], [outside,user],
 ['BP/scripts/local.js',api], ['BP/commands/real.js',dash], ['BP/commands/empty.js',''],
 ['BP/commands/types.d.ts','export declare const x: number;'], ['BP/textures/item.png',null]
]);
const snapshot=JSON.stringify([...base]);
const plan=(selected,overrides=[],options={})=>ScriptRepair.plan({files:new Map([...base,...overrides]),selected,...options});
function changes(result) {
 assert.deepEqual(result.issues,[]);
 const map=new Map(result.changes.map(({path,text})=>[path,text]));
 assert.equal(map.size,result.changes.length,'only one write per file');
 return map;
}
function blocked(result,code) {
 assert.deepEqual(result.changes,[],'all-or-nothing preview');
 assert(result.issues.some(x=>x.code===code),JSON.stringify(result.issues));
}

const inspect=plan([]);
assert.deepEqual(inspect.changes,[]);
assert.deepEqual(inspect.candidates.map(c=>c.path),[helper,main]);
const node=inspect.candidates.find(c=>c.path===main);
assert.equal(node.reason,'entry');
assert.equal(node.to,target);
assert.deepEqual(new Set(node.incoming),new Set([pack,helper,outside]));
assert.deepEqual(new Set(node.outgoing),new Set([helper,'BP/scripts/local.js']));

// Moving one end of a cycle rewrites both directions and preserves TS
// imports, comments, strings, byte order marks and line endings.
const one=changes(plan([main]));
assert.equal(one.get(main),null);
assert.equal(one.get(target),script.replace('from "./lib/math.js"','from "../commands/lib/math.js"').replace('../scripts/local.js','./local.js'));
assert.equal(one.get(helper),util.replace('../main.js','../../scripts/main.js'));
assert.equal(one.get(outside),user.replace('../commands/main.js','./main.js'));
assert.equal(one.get(pack),raw.replace('"./commands/main.js"','"./scripts/main.js"'));
assert.equal(one.size,5);
const both=changes(plan([main,helper,main]));
assert.equal(both.get(helper),null);
assert.equal(both.get(moved),util);
assert.equal(both.get(target),script.replace('../scripts/local.js','./local.js'));
assert.equal(both.get(outside),user.replaceAll('../commands/','./'));
assert.equal(both.size,6);
assert.equal(globalThis.__movedModuleExecuted,undefined);
assert.equal(JSON.stringify([...base]),snapshot);
const after=new Map(base);
for (const [path,text] of both) if(text===null) after.delete(path); else after.set(path,text);
assert.deepEqual(ScriptRepair.plan({files:after}).candidates,[]);

const mixed=plan([main],[['BP/commands/mixed.js',dash+';\n'+api]]);
assert(!mixed.candidates.some(c=>c.path.endsWith('mixed.js')));
assert(!mixed.changes.some(c=>c.path.endsWith('mixed.js')));
blocked(plan(['BP/commands/real.js']),'unsafe');
blocked(plan([main,'BP/commands/../outside.js']),'unsafe');
blocked(plan([main],[['BP/commands/real.js','import "./main.js";\n'+dash]]),'protected');
blocked(plan([main],[[target,'existing']]),'conflict');
blocked(plan([main],[['BP/Scripts/MAIN.JS',null]]),'conflict');
blocked(plan([main],[['BP/scripts/main.ts',api]]),'conflict');
blocked(plan([main],[['BP/scripts/main.js/nested',null]]),'conflict');
blocked(plan([main],[],{dirs:new Set([target])}),'conflict');
blocked(plan([main,helper],[['BP/scripts/lib',null]]),'conflict');
blocked(plan([main],[[main,api+'import "./not-here.js";']]),'missing');
blocked(plan([main],[[main,api+'import "./x";'],['BP/commands/x.js',api],['BP/commands/x.ts',api]]),'ambiguous');
blocked(plan([main],[[outside,'const path="./main.js"; import(path);']]),'dynamic');
blocked(plan([main],[[outside,null]]),'unreadable');
blocked(plan([main],[[pack,raw.replace('"modules":','"modules":[], "\\u006dodules":')]]),'manifest');
blocked(plan([main],[[pack,raw.slice(0,-4)]]),'manifest');
blocked(plan([main],[],{manifest:{modules:[{type:'script',entry:'commands/other.js'}]}}),'manifest');

const missing=changes(plan([main],[[main,api+'import "./local.js";']]));
assert.equal(missing.get(target),api+'import "./local.js";');
const indexes=changes(plan([main],[[main,api+'export * from "./utils";'],['BP/commands/utils/index.js','export const n=2;']]));
assert.equal(indexes.get(target),api+'export * from "../commands/utils";');
const triple='/// <reference path="types.d.ts" />\n'+api;
assert.equal(changes(plan([main],[[main,triple]])).get(target),triple.replace('types.d.ts','../commands/types.d.ts'));
const importer=api+'export async function load(){return import("../commands/main.js")}\nconst other=require("../commands/main.js");';
assert.equal(changes(plan([main],[[outside,importer]])).get(outside),importer.replaceAll('../commands/','./'));

const custom='addon/behaviors', ts=custom+'/commands/start.ts', manifest=custom+'/manifest.json';
const v2='{"format_version":2,"modules":[{"type":"script","entry":"commands/start.js"}]}';
const result=ScriptRepair.plan({bp:custom,selected:[ts],files:new Map([[manifest,v2],[ts,api]])});
assert.equal(changes(result).get(manifest),v2.replace('commands/','scripts/'));
assert.equal(changes(result).get(custom+'/scripts/start.ts'),api);
console.log('Script repair passed: graph, cyclic moves, lexical edits, JSONC V2/V3, conflicts, protected Dash, re-open and inert source.');
