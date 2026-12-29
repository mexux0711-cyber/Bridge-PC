'use strict';
const assert = require('node:assert/strict');
const D = require('../app/assets/script-detect.js');
assert.equal(globalThis.ScriptDetect, D);
let checks = 0;
function check(path,text,kind,dir,ambiguous=false,context={}) {
 const result=D.classify({path,text,...context});
 assert.deepEqual([result.kind,result.dir,result.ambiguous],[kind,dir,ambiguous],
  JSON.stringify({path,text:text.slice(0,140),result}));
 checks++;
 return result;
}
const scripts='BP/scripts', command='BP/commands';
const api='import {world} from "@minecraft/server";';
const dash='export default defineCommand(({name, schema, template})=>{'+
 'name("saludar");schema([{arguments:[{type:"selector"}]}]);'+
 'template(([player])=>["say Hello "+player]);})';
const component='export default defineComponent(({name,template})=>{'+
 'name("test:shiny"); template((p,{create})=>create(p,"minecraft:item/components"));})';
const tick=String.fromCharCode(96);

// 1–4. ESM, TypeScript, helpers, relative imports and re-exports.
assert.equal(check('main.js',api,'script',scripts).reason,'module');
check('panel.ts','import type {FormResponse} from "@minecraft/server-ui";','script',scripts);
for (const name of ['server-admin','server-net','common','vanilla-data','server-gametest','math','server-editor'])
 check(name+'.ts','import "@minecraft/'+name+'";','script',scripts);
for (const code of ['export const add=(a,b)=>a+b','class Local {}','function add(a,b){return a+b}',
                    'export interface Options { done:boolean }','const π = 3.14;'])
 assert.equal(check('helper.ts',code,'script',scripts).reason,'helper');
assert.equal(check('entry.js','export {x} from "./helper.js";','script',scripts).reason,'relative');

// 5. Route each module in a tree. The importer's graph handles the batch.
const tree=[
 ['BP/scripts/main.js','import "./lib/tools.js";',scripts],
 ['BP/scripts/lib/tools.ts','export * from "./nested/color.js";',scripts+'/lib'],
 ['scripts/lib/nested/color.js','export const color="blue";',scripts+'/lib/nested']
];
for (const [path,text,target] of tree) check(path,text,'script',target);
check('scripts\\gui\\panel.ts',api,'script',scripts+'/gui');
check('misc/download.js',api,'script',scripts);

// 6–7. Calling and registering Minecraft commands is runtime code.
for (const text of ['player.runCommand("say hi")','runCommand("help")',
 'event.customCommandRegistry.registerCommand(desc,callback)',
 'system.beforeEvents.startup.subscribe(e=>e.customCommandRegistry.registerEnum("test:mode",[]));',
 'registry.registerCustomComponent("test:special",{})'])
 assert.equal(check('BP/commands/main.js',text,'script',scripts).reason,'api');

// 8–11. Dash factories and the optional wrapper syntax, Molang AST and functions.
check('saludar.js',dash,'command',command);
check('commands/chat/saludar.ts',dash,'command',command+'/chat');
check('chat.js','export default ({name,schema,template})=>{name("chat"); schema([]); template(()=>["say hi"])}',
      'command',command);
check('chat.js','Bridge.register(class {static command_name="hi"; onApply(){return ["say hi"]}})',
      'command',command);
check('chat.js','export default ctx=>{ctx.name(id);ctx.template(createText)}','command',command);
check('item.js','Bridge.register(class {static component_name="x:y";static type="item";})',
      'component','BP/components/item');
check('shiny.ts',component,'component','BP/components/item');
check('components/block/test.ts','export default defineComponent<Opts>(({name})=>name("x:y"))',
      'component','BP/components/block');
check('component.ts','export default defineComponent(({name})=>name("x:y"))',
      'component','BP/components/entity',true);
check('generated.ts','export default (ast) => {}','molang',scripts+'/molang');
check('scripts/molang/nested/pass.js','export default node=>node','molang',scripts+'/molang/nested');
check('start.mcfunction','say hello','function','BP/functions');
check('functions/events/start.mcfunction','say hello','function','BP/functions/events');

// 12–15. Blank, minified, comments, malformed code. Never execute the source.
check('empty.js','','script',scripts,true);
check('tiny.JS','import{world as a}from"@minecraft/server";a.getAllPlayers()','script',scripts);
check('comment.js','// '+dash+'\n/* runCommand("x") */\n','script',scripts,true);
check('bad.js','export const = ;','script',scripts,true);
assert(check('bad.ts',api+'function fail( {','script',scripts,true).unsafe);
check('inert.ts','globalThis.detectorExecuted=true; throw Error("never")','script',scripts,true);
assert.equal(globalThis.detectorExecuted,undefined);

// Generator scripts do not have a universal output folder.
const generate='import {createCollection} from "@bridge/generate";export default createCollection();';
check('generate.ts',generate,'generator','BP',true);
check('RP/models/mobs/generate.ts',generate,'generator','RP/models/mobs');
check('BP/entities/bird.js','export default {"minecraft:entity":{}}','generator','BP/entities');
check('BP/content.ts','export default function helper(){return 42}','script',scripts);
check('BP/commands/bad.ts',generate,'generator','BP',true);
check('notes.txt',api,'other','',true);

// User choices override suggestions. Unsafe roots never propagate to suggestions.
const config={packs:{behaviorPack:'./mod/content',resourcePack:'./mod/textures'}};
check('main.js',api,'script','mod/content/scripts',false,{config});
check('mod/textures/models/test.js',generate,'generator','mod/textures/models',false,{config});
check('main.js',api,'script',scripts,false,{folder:'../bad',config:{packs:{behaviorPack:'../outside'}}});
check('main.js',api,'command','BP/commands/custom',false,{folder:'BP/commands/custom/'});
check('main.ts','','script','BP/libs',false,{folder:'BP/libs'});
check('cmd.js',dash,'command',command,true,{config:{compiler:false}});
check('cmd.js',dash,'command',command,false,{config:{compiler:{plugins:[['customCommands',{}]]}}});
const manifest={format_version:3,modules:[{type:'script',entry:'./scripts/lib/load.js'}]};
assert.equal(check('load.ts','init()','script',scripts+'/lib',false,{manifest}).reason,'manifest');
assert.equal(check('commands/x.ts','load()','script',scripts,false,
 {manifest:{modules:[{type:'script',entry:'commands/x.js'}]}}).reason,'manifest');
check('BP/commands/a.ts','export function a(){}','script',scripts,true);
for(const refs of [true,['BP/commands/a.js'],new Set(['BP/commands/a.ts'])])
 assert.equal(check('BP/commands/a.ts','export function a(){}','script',scripts,false,{refs}).reason,'reference');
assert.equal(check('BP/commands/a.js',api+dash,'command',command,true).reason,'conflict');
check('BP/commands/a.js','// defineCommand\n'+api,'script',scripts);
check('BP/commands/a.js',dash,'command',command,true,{refs:true});

// Token offsets are JS string indexes. Quotes, comments and line endings are retained.
const input=[
 '/// <reference path="./defs.d.ts" />',
 '/* 🧩 */ import /* ignored */ "./start.js"',
 'import type {Item} from "../types.js";',
 'import foo, * as bar from "./f.js";',
 'import other = require("./other");',
 'export type {A} from "./type.js";',
 'export * as x from "./all.js";',
 'const next=import('+tick+'./late'+tick+');',
 'const another=import("./opts.json", {with:{type:"json"}});',
 'require.resolve("./path")',
 'const x='+tick+'import("fake") $'+'{import("./real")}' +tick+';',
 'const re = /import\\("fake"\\)/; // import "fake"',
 'const label = "export default defineCommand()"; /* require("fake") */',
 'obj.require("fake"); obj.import("fake"); import.meta.url;'
].join('\r\n');
const actual=D.refs(input);
assert.equal(actual.unsafe,false);
assert.deepEqual(actual.map(x=>x.specifier),['./defs.d.ts','./start.js','../types.js','./f.js','./other',
 './type.js','./all.js','./late','./opts.json','./path','./real']);
for (const {start,end,specifier} of actual) {
 assert.equal(input.slice(start,end),specifier);
 assert.equal(input[start-1],input[end]);
}
assert.deepEqual(D.refs('/* import "x" */ const x = /export default defineCommand/;'),[]);
for (const dynamic of ['import(path)','require("./x"+variable)','import("./a\\x2ejs")',
 'import('+tick+'./$'+'{file}'+tick+')','import "x','import {x} from',
 '/* unterminated','('.repeat(1025),';'.repeat(160001),' '.repeat(2*1024*1024+1)])
 assert.equal(D.refs(dynamic).unsafe,true,dynamic.slice(0,80));
assert.equal(D.dir('component',config,'block'),'mod/content/components/block');
assert.equal(D.dir('other'),'');
console.log(checks+' script classifications passed, plus UTF-16 reference ranges, inert input, dynamic imports and size limits.');
