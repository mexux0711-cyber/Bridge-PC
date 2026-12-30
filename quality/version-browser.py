"""Exercise IndexedDB, the shared pack planner and ZIP bytes without writing to a device."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
import browser


def exercise(page, pc, out, locale):
    page.wait_for_function('!!window.LiveState && !!window.LiveSync')
    result = page.evaluate("""async()=>{
        const {increment,packIds}=await import('/block-review.js'),state=LiveState
        const eq=(a,b,label)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error(label+' '+JSON.stringify([a,b]))}
        const rejected=async (promise,why)=>eq(await promise.then(()=>'',e=>e.message),why,'expected failure')
        const project={app:{}}
        project.app.project=project
        const encode=data=>new TextEncoder().encode(JSON.stringify(data))
        const doc=(map,kind)=>JSON.parse(new TextDecoder().decode(map.get(kind+'/manifest.json')))
        const version=n=>[1,0,n]
        const make=()=>{
            const bp=crypto.randomUUID(),rp=crypto.randomUUID(),raw=new Map()
            for(const [kind,uuid,type] of [['BP',bp,'data'],['RP',rp,'resources']]){
                const m={format_version:2,header:{uuid,version:version(0)},
                    modules:[{uuid:crypto.randomUUID(),type,version:version(0)}]}
                if(kind==='BP')m.dependencies=[{uuid:rp,version:version(0)}]
                raw.set(kind+'/manifest.json',encode(m))
            }
            return {bp,rp,raw}
        }
        const inspect=(map,n,m=n)=>{
            const bp=doc(map,'BP'),rp=doc(map,'RP')
            eq(bp.header.version,version(n),'BP')
            eq(bp.modules[0].version,version(n),'BP module')
            eq(rp.header.version,version(m),'RP')
            eq(rp.modules[0].version,version(m),'RP module')
            eq(bp.dependencies[0].version,version(m),'BP -> RP')
        }
        const known=async({bp,rp},n,m=n)=>{
            const v=await state.known([bp,rp])
            eq(v[bp],version(n),'BP receipt')
            eq(v[rp],version(m),'RP receipt')
        }
        const compile=async(raw,tx,n,m)=>{
            const edited=tx?increment(raw,tx,await state.known(packIds(raw))):raw
            inspect(edited,n,m)
            inspect(raw,0)
            return edited.get('BP/manifest.json')
        }
        const normal=({raw},n,write=()=>true,m=n)=>state.exportPack(project,true,tx=>compile(raw,tx,n,m),write)
        const quick=async({raw,bp},n,m=n)=>{
            const payload=await state.prepareDeploy(raw)
            inspect(payload.files,n,m)
            inspect(raw,0)
            const link=await state.get(bp)
            const sent=await state.send({deploy:async(blob,name)=>{
                eq(Array.from(new Uint8Array(await blob.slice(0,2).arrayBuffer())),[80,75],'archive')
                eq(name.endsWith('.mcaddon'),true,'filename')
                return true
            }},bp,link,payload,()=>true)
            eq(sent.history.slice(0,2).map(r=>r.status),['sent','prepared'],'handoff only')
        }
        const example=make()
        await normal(example,1)
        const stale=await state.prepareDeploy(example.raw)
        await normal(example,2)
        let calls=0
        const io={deploy:async()=>{calls++;return true}}
        const send=(p,valid=true)=>state.send(io,example.bp,stateLink,p,()=>valid)
        const stateLink=await state.get(example.bp)
        await rejected(send(stale),'changed')
        await rejected(send(await state.prepareDeploy(example.raw),false),'changed')
        eq(calls,0,'stale handoffs blocked')
        await known(example,2)
        await quick(example,3)
        await known(example,3)
        const reverse=make()
        await quick(reverse,1)
        await normal(reverse,2)
        await known(reverse,2)
        // Declining the preview, cancelling the picker or a failed write consumes no version.
        eq(await state.exportPack(project,true,async tx=>{
            await compile(example.raw,tx,4)
            return null
        },()=>{throw Error('unexpected handoff')}),false,'preview declined')
        eq(await normal(example,4,()=>false),false,'cancelled')
        await rejected(normal(example,4,()=>{throw Error('storage')}),'storage')
        await known(example,3)
        await state.exportPack(project,false,tx=>{
            eq(tx.manual,true,'disabled')
            return compile(example.raw,tx,0)
        },()=>true)
        await known(example,3)
        const manual=make()
        const newer=doc(manual.raw,'BP')
        newer.header.version=version(8)
        manual.raw.set('BP/manifest.json',encode(newer))
        const manualExport=async tx=>{
            const data=increment(manual.raw,tx,await state.known(packIds(manual.raw)))
            eq(data===manual.raw,true,'no manual mutation')
            return data.get('BP/manifest.json')
        }
        await state.exportPack(project,false,manualExport,()=>false)
        await state.exportPack(project,false,manualExport,()=>true)
        await known(manual,8,0)
        const next=await state.prepareDeploy(manual.raw)
        inspect(next.files,9,1)
        let count=0
        await state.exportPack(project,true,async tx=>{
            const data=await compile(example.raw,tx,4)
            if(!count++)throw Error('recheck')
            return data
        },()=>true)
        eq(count,2,'review again')
        await known(example,4)
        let ready,release
        const started=new Promise(resolve=>ready=resolve)
        const hold=new Promise(resolve=>release=resolve)
        const first=normal(example,5,()=>{ready();return hold})
        await Promise.race([started,first.then(()=>{throw Error('no write')})])
        await rejected(normal(example,5),'busy')
        await rejected(send(await state.prepareDeploy(example.raw)),'busy')
        eq(calls,0,'duplicate handoffs blocked')
        release(true)
        await first
        await known(example,5)
        // A legacy export may be ahead for one UUID and Quick Deploy for the other.
        const old=make()
        localStorage.setItem('superior.export.'+old.bp,'1.0.7')
        localStorage.setItem('superior.export.'+old.rp,'1.0.1')
        const db=await new Promise((ok,bad)=>{
            const req=indexedDB.open('superior.live.v1')
            req.onsuccess=()=>ok(req.result);req.onerror=()=>bad(req.error)
        })
        const seed=entries=>new Promise((ok,bad)=>{
            const tx=db.transaction('versions','readwrite')
            for(const [id,value] of entries)tx.objectStore('versions').put(value,id)
            tx.oncomplete=ok;tx.onabort=()=>bad(tx.error)
        })
        await seed([[old.bp,version(2)],[old.rp,version(6)]])
        await known(old,7,6)
        await quick(old,8,7)
        await normal(old,9,()=>true,8)
        await known(old,9,8)
        await seed([['pending:'+old.bp,version(10)]])
        await normal(old,11,()=>true,9)
        await known(old,11,9)
        db.close()
        return ['1.0.1 -> 1.0.2 -> 1.0.3','reverse','legacy','interrupted','cancel','failure',
                'disabled','recheck','stale','double click','dependencies','immutable input']
    }""")
    print(locale, 'IndexedDB and mock handoff:', ', '.join(result))
    return result


if __name__ == '__main__':
    browser.exercise = exercise
    with sync_playwright() as pw:
        mobile = browser.run(pw, Path(sys.argv[1] if len(sys.argv) > 1 else 'app/assets'), False, None)
        if len(sys.argv) > 2:
            assert mobile == browser.run(pw, Path(sys.argv[2]), True, None)
