// Exercise the shipped Monaco JSON worker without network or a mock schema resolver.
'use strict';
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const vm = require('node:vm');
const dir = process.argv[2] || 'app/assets';
const pack = file => JSON.parse(execFileSync(process.platform==='win32'?'tar.exe':'unzip',
    [process.platform==='win32'?'-xOf':'-p', dir+'/packages.zip', 'packages/'+file+'.json'],
    {encoding:'utf8',maxBuffer:32*1024*1024}));
const worker = fs.readFileSync(dir+'/assets/json.worker-f2d70086.js', 'utf8');
const ctx = vm.createContext({self:{},console,setTimeout,clearTimeout,URL,TextEncoder,TextDecoder,
    performance,navigator:{userAgent:'Node'},queueMicrotask});
vm.runInContext(worker+';globalThis.createJSON=(c,s)=>new Xo(c,s);',ctx);
const prefix = 'file:///data/packages/minecraftBedrock/schema/';
const dict = {...pack('common/schemas'), ...pack('minecraftBedrock/schemas')};
const {formatVersions, currentStable} = pack('minecraftBedrock/formatVersions');
dict[prefix+'project/formatVersionEnum.json'] = {type:'string',enum:formatVersions};
// This dynamic enum is normally supplied by the open entity's event index.
dict[prefix+'entity/dynamic/currentContext/eventEnum.json'].enum = ['dr:done'];
const blockIndex = pack('minecraftBedrock/lightningCaches')['file:///data/packages/minecraftBedrock/lightningCache/block.json'];
const tagPaths = blockIndex.filter(x=>x.cacheKey==='tag').flatMap(x=>x.path);
for (const path of ['minecraft:block/components','minecraft:block/components/minecraft:tags',
    'minecraft:block/permutations/*/components/minecraft:tags']) assert(tagPaths.includes(path),path);
assert.equal(dict[prefix+'general/reference/identifiers.json'].definitions.voxel_shape_identifiers.anyOf[0].$ref,
    '../../voxelShape/dynamic/identifierEnum.json');
const additions = require('./changes/components.json');
const toTuple = v => v.split('.').map(Number);
function cmp(a,b) {
    const x = toTuple(a), y = toTuple(b);
    return x[0]-y[0] || x[1]-y[1] || x[2]-y[2];
}
const [major,minor,patch] = toTuple(currentStable);
const future = [[major,minor,patch+1],[major,minor,patch+10],[major,minor,patch+100],
    [major,minor+1,0],[major,100,0],[major+1,0,0]].map(v=>v.join('.'));
const targets = [...new Set([...formatVersions.filter(v=>cmp(v,'1.26.10')>=0),
    '1.26.30','1.26.40','1.26.45','1.26.50','1.26.60','1.26.70',...future])];
for (const text of ['1.26.30','1.26.40','1.26.50','1.26.60','1.26.70'])
    assert(formatVersions.includes(text), 'Missing target '+text);

async function check(kind,folder,basic,minCount) {
    const path = 'file:///projects/sample/BP/'+folder+'/autotest.json';
    const schemas = Object.entries(dict).map(([uri,schema])=>({uri,schema,
        fileMatch:uri===prefix+kind+'/main.json'?[path]:undefined}));
    let value,version=0;
    const w = ctx.createJSON({getMirrorModels:()=>[{uri:path,getValue:()=>value,version}]},
        {languageId:'json',languageSettings:{validate:true,schemas}});
    async function suggestions(fmt,body) {
        const input = {format_version:fmt,['minecraft:'+kind]:{description:{identifier:'test:test'},...body}};
        const [left,right] = JSON.stringify(input).split('"slot":"|"');
        value = left+'  '+right;
        version++;
        const out = await w.doComplete(path,{line:0,character:left.length+1});
        return Array.from(out?.items||[]);
    }
    const suggest = async (fmt,body) => new Set((await suggestions(fmt,body)).map(x=>x.label));
    async function snippet(fmt,body,key) {
        const item = (await suggestions(fmt,body)).find(x=>x.label===key);
        return item?.textEdit?.newText || item?.insertText || '';
    }
    // Ignore unrelated file-version notices on simulated future targets.
    async function valid(fmt,body,expected) {
        value = JSON.stringify({format_version:fmt,['minecraft:'+kind]:{description:{identifier:'dr:probe'},...body}});
        version++;
        const marks = (await w.doValidation(path)).filter(d=>d.range.start.character>=value.indexOf('"minecraft:'+kind+'"'));
        assert.equal(!marks.length,expected,kind+' '+fmt+' '+JSON.stringify(body)+' '+marks.map(d=>d.message.slice(0,95)));
    }
    const reviewed = ['1.21.130','1.26.0','1.26.10','1.26.20','1.26.30','1.26.40',
        '1.26.49','1.26.50','1.26.60','1.26.70','1.27.0','2.0.0'];
    for (const fmt of reviewed) {
        if (kind==='block') {
            const modern = cmp(fmt,'1.26.20')>=0;
            for (const wrap of [components=>({components}), components=>({permutations:[{condition:'true',components}]})]) {
                const insert = await snippet(fmt,wrap({slot:'|'}),'minecraft:tags');
                assert.equal(insert.includes('['),modern,'block tag completion '+fmt);
                if (!modern) continue;
                await valid(fmt,wrap({'minecraft:tags':['dr:wood']}),true);
                await valid(fmt,wrap({'minecraft:tags':{tags:['dr:wood']}}),false);
                await valid(fmt,wrap({'minecraft:tags':['unnamespaced']}),false);
                await valid(fmt,wrap({'tag:dr:wood':{}}),false);
            }
        } else if (kind==='entity') {
            const modern = cmp(fmt,'1.26.50')>=0;
            const timer = 'minecraft:timer';
            for (const wrap of [components=>({components}), components=>({component_groups:{'dr:clock':components}})]) {
                const time = x => wrap({[timer]:{time:x}});
                const keys = await suggest(fmt,time({slot:'|'}));
                assert.equal(keys.has('min') && keys.has('max'),modern,'timer range keys '+fmt);
                if (modern) {
                    const insert = await snippet(fmt,wrap({[timer]:{slot:'|'}}),'time');
                    assert.match(insert,/"min".*"max"/s,'timer completion '+fmt);
                }
                await valid(fmt,time([2,5]),!modern);
                await valid(fmt,time(2),true);
                if (!modern) continue;
                await valid(fmt,time({min:2,max:5}),true);
                await valid(fmt,time({min:2}),false);
                await valid(fmt,wrap({[timer]:{randomInterval:true,looping:false,time:{min:2,max:5},
                    time_down_event:{event:'dr:done',target:'self'}}}),true);
                await valid(fmt,wrap({[timer]:{time_down_event:'dr:done',random_time_choices:[{value:1,weight:2}]}}),true);
                await valid(fmt,wrap({[timer]:{time:2,random_time_choices:[{value:3}]}}),false);
                await valid(fmt,wrap({[timer]:{randomInterval:'true'}}),false);
                await valid(fmt,wrap({[timer]:{random_time_choices:[{value:1,weight:1.5}]}}),false);
            }
        } else {
            assert((await snippet(fmt,{components:{slot:'|'}},'minecraft:tags')).includes('{'),kind+' tag completion '+fmt);
            await valid(fmt,{components:{'minecraft:tags':{tags:['dr:wood']}}},true);
            await valid(fmt,{components:{'minecraft:tags':['dr:wood']}},false);
        }
    }
    if (kind==='biome') return;
    if (kind==='block') for (const fmt of ['1.26.0','1.26.20','1.26.70']) {
        const rule = enabled_directions=>({components:{'minecraft:connection_rule':{enabled_directions}}});
        await valid(fmt,rule(['north','east']),true);
        await valid(fmt,rule('north'),false);
        await valid(fmt,rule(['up']),false);
        if (cmp(fmt,'1.26.20')>=0) {
            await valid(fmt,{permutations:[{condition:'true',components:{'minecraft:block_entity':{}}}]},false);
        }
        const boxes = x=>({components:{'minecraft:collision_box':x}});
        await valid(fmt,boxes([{min:[0,0,0],max:[16,16,16]}]),cmp(fmt,'1.26.70')>=0);
        if (fmt==='1.26.70') {
            await valid(fmt,boxes([]),false);
            await valid(fmt,boxes([{}]),false);
            await valid(fmt,boxes([{min:[0,0,0],max:[16,25,16]}]),false);
        }
    }
    if (kind==='entity') for (const fmt of ['1.26.50','1.26.60','1.26.70']) {
        const modern = cmp(fmt,'1.26.60')>=0;
        const fields = await suggest(fmt,{components:{slot:'|'}});
        assert(fields.has('minecraft:vertical_movement_action') && !fields.has('mincraft:vertical_movement_action'));
        const component=(name,o,ok)=>valid(fmt,{components:{['minecraft:'+name]:o}},ok);
        await component('attack',{damage:[1,3]},!modern);
        await component('attack',{damage:3},true);
        await component('economy_trade_table',{cured_discount:[1,3]},!modern);
        await component('transformation',{delay:3},!modern);
        if (modern) {
            await component('attack',{damage:{min:1,max:3}},true);
            await component('attack',{damage:{range_min:1,range_max:3}},false);
            await component('economy_trade_table',{cured_discount:{min:-10,max:-1}},true);
            await component('transformation',{transformation_sound:['dr:test'],delay:{value:2,block_chance:0.2}},true);
            await component('transformation',{begin_transform_sound:'dr:test'},false);
            await component('transformation',{delay:{value:-1}},false);
            await component('transformation',{delay:{block_assist_chance:1.1}},false);
            await component('buoyant',{liquid_blocks:['']},false);
            await component('buoyant',{movement_type:'waves',liquid_blocks:[{name:'minecraft:water'}]},true);
            await component('shareables',{items:{}},false);
            await component('healable',{items:['minecraft:apple']},false);
        }
    }
    const at = (fmt,name) => suggest(fmt,{components:{['minecraft:'+name]:{slot:'|'}}});
    const components = fmt => suggest(fmt,{components:{slot:'|'}});
    for (const fmt of (kind==='item' ? ['1.21.130','1.26.0',...targets] : targets)) {
        const keys = await components(fmt);
        const count = [...keys].filter(k=>k.startsWith('minecraft:')).length;
        const title = kind+' '+fmt;
        assert(count >= minCount && keys.has('minecraft:'+basic),title+' lost core completions, count '+count);
        for (const [name,entry] of Object.entries(additions[kind].components))
            assert.equal(keys.has(name),cmp(fmt,entry.since)>=0,title+' '+name);
        if (kind==='item') {
            const use = await at(fmt,'use_modifiers');
            assert.equal(use.has('start_using'),cmp(fmt,'1.26.30')>=0,title+' start_using');
            assert((await at(fmt,'cooldown')).has('type'),title+' cooldown type');
        }
        if (kind==='block') {
            const fields = await at(fmt,'destructible_by_mining');
            assert.equal(fields.has('base_time_to_destroy'),cmp(fmt,'1.26.70')>=0,title+' ticks');
            assert.equal(fields.has('seconds_to_destroy'),cmp(fmt,'1.26.70')<0,title+' seconds');
            const perm = await suggest(fmt,{permutations:[{condition:'true',components:{slot:'|'}}]});
            assert(perm.has('minecraft:geometry') && !perm.has('minecraft:block_entity'),title+' permutations');
            if (cmp(fmt,'1.26.30')>=0) {
                const geom = await at(fmt,'geometry');
                assert(geom.has('culling_shape'),title+' culling shape');
                assert.equal(geom.has('n_way_visual_rotation'),cmp(fmt,'1.26.40')>=0,title+' visual rotation');
            }
        }
        if (kind==='entity') {
            const group = await suggest(fmt,{component_groups:{'test:group':{slot:'|'}}});
            assert(group.has('minecraft:health'),title+' component groups');
            const trail = await at(fmt,'trail');
            assert.equal(trail.has('radius'),cmp(fmt,'1.26.60')>=0 && cmp(fmt,'1.26.70')<0,title+' radius');
            assert.equal(trail.has('shape'),cmp(fmt,'1.26.70')>=0,title+' trail shape');
            const impact = await suggest(fmt,{components:{'minecraft:projectile':{on_hit:{impact_damage:{slot:'|'}}}}});
            assert.equal(impact.has('death_message_override'),cmp(fmt,'1.26.70')>=0,title+' projectile');
        }
        if (fmt===currentStable) console.log(title, count, 'component and behavior keys');
    }
    for (const bad of ['broken','1.26.70x','1.27','1.26.080','0.90.1'])
        assert(!(await components(bad)).has('minecraft:'+basic),kind+' accepted '+bad);
    assert((await components('1.21.90')).has('minecraft:'+basic),kind+' legacy regression');
    assert.deepEqual(await components(future[0]),await components(currentStable),kind+' fallback');
}
(async()=>{
    await check('block','blocks','geometry',34);
    await check('item','items','icon',43);
    await check('entity','entities','health',370);
    await check('biome','biomes');
    console.log('JSON completions passed for',targets.length,'formats, including',future.length,'simulated targets');
})().catch(err=>{console.error(err);process.exitCode=1});
