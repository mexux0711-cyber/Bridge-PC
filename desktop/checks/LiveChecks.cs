// Test builds only. No discovery, writes or consent automation on real Minecraft paths.
using System;
using System.IO;
using System.Threading.Tasks;

namespace BridgePC {
    internal sealed partial class Host {
        static void PrepareTargets(string roaming,string local){
            foreach(string name in new[]{"Minecraft Bedrock","Minecraft Bedrock Preview"})
                Directory.CreateDirectory(Path.Combine(roaming,name,@"users\shared\games\com.mojang"));
            foreach(string family in new[]{"MinecraftUWP","MinecraftWindowsBeta"})
                Directory.CreateDirectory(Path.Combine(local,@"Packages\Microsoft."+family+@"_8wekyb3d8bbwe\LocalState\games\com.mojang"));
            Directory.CreateDirectory(Path.Combine(output,"custom"));
            string world=Path.Combine(roaming,@"Minecraft Bedrock\users\1234567\games\com.mojang\minecraftWorlds\Sun\behavior_packs\Luna");
            Directory.CreateDirectory(world);
            File.WriteAllText(Path.Combine(world,"manifest.json"),"{\"header\":{\"uuid\":\"world\"}}");
            string root=Path.Combine(roaming,@"Minecraft Bedrock\users\shared\games\com.mojang");
            string global=Path.Combine(root,@"behavior_packs\Luna");
            Directory.CreateDirectory(global);
            File.WriteAllText(Path.Combine(global,"manifest.json"),"{/* JSONC */\"header\":{\"uuid\":\"global\"}}");
            Directory.CreateDirectory(Path.Combine(root,@"resource_packs\Malformed"));
            File.WriteAllText(Path.Combine(root,@"resource_packs\Malformed\manifest.json"),"{");
            if(MinecraftTarget.Normalize(Path.Combine(root,"behavior_packs"))!=root)throw new Exception("Collection picker");
            try{MinecraftTarget.Normalize(Path.GetDirectoryName(Path.GetDirectoryName(world)));throw new Exception("World allowed");}
            catch(TargetError e){if(e.Message!="unsafe")throw;}
            string workspace=Path.Combine(output,"workspace");
            Directory.CreateDirectory(workspace);
            File.WriteAllText(Path.Combine(workspace,".bridge-pc-workspace.json"),"{}");
            try{MinecraftTarget.Normalize(workspace);throw new Exception("Workspace allowed");}
            catch(TargetError e){if(e.Message!="unsafe")throw;}
        }

        async Task CheckTargets(){
            await Step("Live Sync GDK, Preview, UWP, custom selection and world inventory",@"
                const api=MinecraftTarget, roots=await api.list();
                if(roots.length!==4||roots.filter(x=>x.label.includes('Preview')).length!==2)throw Error('discovery');
                const {id}=roots[0];
                const loc='development_behavior_packs/Luna/scripts/demo.js';
                const mustFail=async(p,code)=>{
                 try {await p} catch(e){if(e.message===code)return;throw e}
                 throw Error('expected '+code);
                };
                await mustFail(api.write(id,loc,null,new Uint8Array(1)),'permission');
                const packs=await api.scan(id);
                if(packs.length!==3||!packs.some(p=>p.path.startsWith('minecraftWorlds/')&&p.manifest?.header.uuid==='world')||
                   !packs.some(p=>p.path==='behavior_packs/Luna'&&p.manifest?.header.uuid==='global')||
                   !packs.some(p=>p.path==='resource_packs/Malformed'&&p.manifest===null))throw Error('inventory');
                await api.open(id);
                const custom=await api.pick();
                if((await api.list()).length!==5)throw Error('picker');
                await api.release(custom.id);
                await mustFail(api.read(custom.id,loc),'permission');
                const preview=roots[1].id;
                await api.scan(preview);
                await api.write(preview,loc,null,new Uint8Array(0));
                if((await api.read(preview,loc)).length!==0||await api.read(id,loc)!==null)throw Error('empty or isolation');
                await api.release(preview);
            ");
            await Step("Live Sync hashes, atomic replacement, conflicts, deletion and path boundaries",@"
                const api=MinecraftTarget,id=(await api.list())[0].id;
                const lang='development_resource_packs/Árbol/texts/es_ES.lang';
                const loc='development_behavior_packs/Luna/scripts/demo.js';
                const mustFail=async(p,code)=>{
                 try {await p} catch(e){if(e.message===code)return;throw e}
                 throw Error('expected '+code);
                };
                const bytes=new Uint8Array(1024*1024+17).map((_,n)=>n%251);
                const sha=async data=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',data))].map(n=>n.toString(16).padStart(2,'0')).join('');
                const old=await sha(bytes);
                await api.write(id,loc,null,bytes);
                const hashes=await api.hashes(id,[loc,lang]);
                if(hashes.length!==2||hashes[0]!==old||hashes[1]!==null||await sha(await api.read(id,loc))!==old)throw Error('bytes');
                await mustFail(api.write(id,loc,null,bytes),'conflict');
                await mustFail(api.write(id,loc,'0'.repeat(64),null),'conflict');
                const next=new TextEncoder().encode('console.info(42)');
                await api.write(id,loc,old,next);
                await mustFail(api.write(id,loc,old,bytes),'conflict');
                if(await sha(await api.read(id,loc))!==await sha(next))throw Error('compare and swap');
                await api.write(id,lang,null,next);
                await api.write(id,loc,await sha(next),null);
                if(await api.read(id,loc)!==null||await sha(await api.read(id,lang))!==await sha(next))throw Error('delete');
                for(const name of ['worlds/X/level.dat','minecraftWorlds/X/behavior_packs/Luna/car.json',
                  'resource_packs/F/../../x','behavior_packs/F/con.js','behavior_packs/F/manifest.json:stream',
                  'behavior_packs/F/.git/config','behavior_packs/F/node_modules/t/a.js','behavior_packs/F/icon.exe',
                  'behavior_packs/F/alias~1.js','behavior_packs/F/a.','behavior_packs/F/a\\b','C:/pack/file.json'])
                    await mustFail(api.write(id,name,null,next),'unsafe');
                const many=await api.hashes(id,Array(128).fill(lang));
                if(many.length!==128||many.some(x=>x!==many[0]))throw Error('batch');
                await api.release(id);
                await mustFail(api.read(id,lang),'permission');
            ");
            await Step("Live Sync native preview, retry, incremental update and restore",@"
                const api=MinecraftTarget,{id}=await api.pick();
                const legacy=(await api.list())[2].id;
                if((await api.scan(legacy)).length)throw Error('UWP');
                await api.release(legacy);
                const enc=s=>new TextEncoder().encode(s);
                const uuid='aaaaaaaa-cccc-dead-beef-777777777777';
                const manifest={header:{uuid,version:[1,0,0]},modules:[{type:'data',uuid:'bbbbbbbb-cccc-dead-beef-777777777777'}]};
                const src=new Map([['BP/manifest.json',enc(JSON.stringify(manifest))],['BP/scripts/a.js',enc('x=1')]]);
                const path='development_behavior_packs/SuperiorBridge-'+uuid+'/scripts/a.js';
                let link=await LiveState.get('native-check');
                const first=await LiveSync.preview(api,id,src);
                if(first.changes.length!==2||await api.read(id,path)!==null)throw Error('preview');
                const broken={...api,write:async(...args)=>{
                    if(args[1].endsWith('manifest.json'))throw Error('busy');
                    await api.write(...args);
                }};
                try{
                    await LiveState.sync(broken,'native-check',{...link,root:{id}},first,()=>true,'1.26.70');
                    throw Error('unexpected success');
                }catch(e){if(e.message!=='busy'||!e.rolledBack)throw e}
                if(await api.read(id,path)!==null)throw Error('rollback');
                link=await LiveState.get('native-check');
                const retry=await LiveSync.preview(api,id,src);
                link=await LiveState.sync(api,'native-check',link,retry,()=>true,'1.26.70');
                src.set('BP/scripts/a.js',enc('x=2'));
                const update=await LiveSync.preview(api,id,src,link.prior);
                if(update.changes.length!==1||update.changes[0].path!==path)throw Error('incremental');
                link=await LiveState.sync(api,'native-check',link,update,()=>true,'1.26.70');
                if(new TextDecoder().decode(await api.read(id,path))!=='x=2')throw Error('apply');
                link=await LiveState.undo(api,'native-check',link);
                if(new TextDecoder().decode(await api.read(id,path))!=='x=1')throw Error('undo');
                link=await LiveState.undo(api,'native-check',link);
                if((await LiveSync.preview(api,id,src)).changes.length!==2)throw Error('relink');
                await LiveState.disconnect(api,'native-check',link);
            ");
        }
    }
}
